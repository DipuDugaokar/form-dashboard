
const express = require('express');
const db = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

// All analytics routes require login.
router.use(requireAuth);


function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function getAnalyticsDateRange(req, res) {
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;

  // No dates supplied: use the default last 30 days.
  if (startDate === undefined && endDate === undefined) {
    return { startDate: null, endDate: null };
  }

  if (
    !isValidDate(startDate) ||
    !isValidDate(endDate) ||
    startDate > endDate
  ) {
    res.status(400).json({
      success: false,
      message: 'Please provide valid startDate and endDate values.'
    });

    return null;
  }

  return { startDate, endDate };
}


// GET /api/analytics/overview
// Admin-only dashboard overview.
router.get('/overview', requireAdmin, async (req, res) => {
  try {
    const [campaignRows] = await db.query(`
      SELECT
        COUNT(*) AS totalCampaigns,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS publishedCampaigns,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draftCampaigns,
        SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archivedCampaigns
      FROM forms
      WHERE deleted_at IS NULL
    `);

    const [submissionRows] = await db.query(`
      SELECT COUNT(*) AS totalSubmissions
      FROM submissions
    `);

    const campaigns = campaignRows[0];
    const submissions = submissionRows[0];

    res.json({
      success: true,
      overview: {
        totalCampaigns: Number(campaigns.totalCampaigns || 0),
        publishedCampaigns: Number(campaigns.publishedCampaigns || 0),
        draftCampaigns: Number(campaigns.draftCampaigns || 0),
        archivedCampaigns: Number(campaigns.archivedCampaigns || 0),
        totalSubmissions: Number(submissions.totalSubmissions || 0)
      }
    });
  } catch (error) {
    console.error('Analytics overview error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve analytics overview.'
    });
  }
});

// GET /api/analytics/submission-trend
// Daily submission counts for the last 30 days.

router.get('/submission-trend', requireAdmin, async (req, res) => {
  try {
    const range = getAnalyticsDateRange(req, res);
    if (!range) return;

    let rows;

    if (range.startDate) {
      [rows] = await db.query(`
        SELECT
          DATE(created_at) AS submissionDate,
          COUNT(*) AS submissionCount
        FROM submissions
        WHERE created_at >= ?
          AND created_at < DATE_ADD(?, INTERVAL 1 DAY)
        GROUP BY DATE(created_at)
        ORDER BY DATE(created_at) ASC
      `, [range.startDate, range.endDate]);
    } else {
      [rows] = await db.query(`
        SELECT
          DATE(created_at) AS submissionDate,
          COUNT(*) AS submissionCount
        FROM submissions
        WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
          AND created_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        GROUP BY DATE(created_at)
        ORDER BY DATE(created_at) ASC
      `);
    }

    const trend = rows.map(row => ({
      date: row.submissionDate,
      count: Number(row.submissionCount || 0)
    }));

    res.json({
      success: true,
      startDate: range.startDate,
      endDate: range.endDate,
      trend
    });

  } catch (error) {
    console.error('Submission trend error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve submission trends.'
    });
  }
});


// GET /api/analytics/utm-performance
// UTM tracking performance for all authenticated users.

router.get('/utm-performance', async (req, res) => {
  try {
    const range = getAnalyticsDateRange(req, res);
    if (!range) return;

    const startDate = range.startDate ||
      new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
        .toISOString().slice(0, 10);

    const endDate = range.endDate ||
      new Date().toISOString().slice(0, 10);

    const dateCondition = `
      s.created_at >= ?
      AND s.created_at < DATE_ADD(?, INTERVAL 1 DAY)
      AND s.utm IS NOT NULL
      AND JSON_LENGTH(s.utm) > 0
    `;

    const dateParams = [startDate, endDate];

    const [summaryRows] = await db.query(`
      SELECT
        COUNT(*) AS totalTrackedSubmissions,
        COUNT(DISTINCT NULLIF(
          JSON_UNQUOTE(JSON_EXTRACT(s.utm, '$.utm_source')),
          ''
        )) AS uniqueSources
      FROM submissions s
      WHERE ${dateCondition}
    `, dateParams);

    const [sourceRows] = await db.query(`
      SELECT
        COALESCE(
          NULLIF(JSON_UNQUOTE(JSON_EXTRACT(s.utm, '$.utm_source')), ''),
          'Not set'
        ) AS source,
        COUNT(*) AS submissionCount
      FROM submissions s
      WHERE ${dateCondition}
      GROUP BY source
      ORDER BY submissionCount DESC, source ASC
    `, dateParams);

    const [mediumRows] = await db.query(`
      SELECT
        COALESCE(
          NULLIF(JSON_UNQUOTE(JSON_EXTRACT(s.utm, '$.utm_medium')), ''),
          'Not set'
        ) AS medium,
        COUNT(*) AS submissionCount
      FROM submissions s
      WHERE ${dateCondition}
      GROUP BY medium
      ORDER BY submissionCount DESC, medium ASC
    `, dateParams);

    const [campaignRows] = await db.query(`
      SELECT
        COALESCE(
          NULLIF(JSON_UNQUOTE(JSON_EXTRACT(s.utm, '$.utm_campaign')), ''),
          'Not set'
        ) AS campaign,
        COUNT(*) AS submissionCount
      FROM submissions s
      WHERE ${dateCondition}
      GROUP BY campaign
      ORDER BY submissionCount DESC, campaign ASC
    `, dateParams);

    res.json({
      success: true,
      startDate,
      endDate,
      totalTrackedSubmissions: Number(
        summaryRows[0]?.totalTrackedSubmissions || 0
      ),
      uniqueSources: Number(summaryRows[0]?.uniqueSources || 0),
      sources: sourceRows.map(row => ({
        source: row.source,
        submissionCount: Number(row.submissionCount || 0)
      })),
      mediums: mediumRows.map(row => ({
        medium: row.medium,
        submissionCount: Number(row.submissionCount || 0)
      })),
      campaigns: campaignRows.map(row => ({
        campaign: row.campaign,
        submissionCount: Number(row.submissionCount || 0)
      }))
    });

  } catch (error) {
    console.error('UTM performance error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve UTM performance.'
    });
  }
});

// GET /api/analytics/campaign-performance
// Submission counts for active and soft-deleted campaigns.

router.get('/campaign-performance', async (req, res) => {
  try {
    const range = getAnalyticsDateRange(req, res);
    if (!range) return;

    let rows;

    if (range.startDate) {
      [rows] = await db.query(`
        SELECT
          f.id AS campaignId,
          f.name AS campaignName,
          f.status AS campaignStatus,
          f.deleted_at AS deletedAt,
          COUNT(s.id) AS submissionCount
        FROM forms f
        LEFT JOIN submissions s
          ON s.form_id = f.id
          AND s.created_at >= ?
          AND s.created_at < DATE_ADD(?, INTERVAL 1 DAY)
        GROUP BY
          f.id,
          f.name,
          f.status,
          f.deleted_at
        ORDER BY submissionCount DESC, f.name ASC
      `, [range.startDate, range.endDate]);
    } else {
      [rows] = await db.query(`
        SELECT
          f.id AS campaignId,
          f.name AS campaignName,
          f.status AS campaignStatus,
          f.deleted_at AS deletedAt,
          COUNT(s.id) AS submissionCount
        FROM forms f
        LEFT JOIN submissions s
          ON s.form_id = f.id
          AND s.created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
          AND s.created_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        GROUP BY
          f.id,
          f.name,
          f.status,
          f.deleted_at
        ORDER BY submissionCount DESC, f.name ASC
      `);
    }

    const campaigns = rows.map(row => ({
      campaignId: row.campaignId,
      campaignName: row.campaignName,
      campaignStatus: row.campaignStatus,
      campaignDeleted: row.deletedAt !== null,
      submissionCount: Number(row.submissionCount || 0)
    }));

    res.json({
      success: true,
      startDate: range.startDate,
      endDate: range.endDate,
      campaigns
    });

  } catch (error) {
    console.error('Campaign performance error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve campaign performance.'
    });
  }
});


module.exports = router;
