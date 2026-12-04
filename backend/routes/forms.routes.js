const express = require('express');
const { randomUUID } = require('crypto');
const path = require('path');
const multer = require('multer');
const db = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth.middleware');
const router = express.Router();
// Campaign banner upload configuration
const bannerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads', 'campaign-banners'));
  },

  filename: (req, file, cb) => {
    const extensions = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp'
    };

    cb(null, `${randomUUID()}${extensions[file.mimetype]}`);
  }
});

const bannerUpload = multer({
  storage: bannerStorage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
    }

    cb(null, true);
  }
});
console.log('FORMS ROUTES FILE LOADED');
// All campaign routes require authentication.
router.use(requireAuth);

function parseJson(value) {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  return value;
}

function validateCampaign(body) {
  const required = [
    'name',
    'brand',
    'market',
    'brandMarketSlug',
    'campaignSlug'
  ];

  for (const field of required) {
    if (typeof body[field] !== 'string' || !body[field].trim()) {
      return `${field} is required.`;
    }
  }

  if (
    !body.definition ||
    typeof body.definition !== 'object' ||
    Array.isArray(body.definition)
  ) {
    return 'definition must be a JSON object.';
  }

  return null;
}


// GET /api/forms
// List campaigns with search and status filters.
router.get('/', async (req, res) => {
  try {
    const { search = '', status = '' } = req.query;

    let sql = `
      SELECT
        id,
        name,
        brand,
        market,
        brand_market_slug AS brandMarketSlug,
        campaign_slug AS campaignSlug,
        status,
        deleted_at AS deletedAt,
        draft_version AS draftVersion,
        published_version AS publishedVersion,
        created_by AS createdBy,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM forms
      WHERE deleted_at IS NULL
    `;

    const params = [];

    if (search.trim()) {
      sql += `
        AND (
          name LIKE ?
          OR brand LIKE ?
          OR market LIKE ?
        )
      `;

      const searchValue = `%${search.trim()}%`;
      params.push(searchValue, searchValue, searchValue);
    }

    if (status.trim()) {
      sql += ` AND status = ?`;
      params.push(status.trim());
    }

    sql += ` ORDER BY updated_at DESC`;

    const [rows] = await db.query(sql, params);

    res.json({ success: true, forms: rows });
  } catch (error) {
    console.error('List forms error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve campaigns.'
    });
  }
});



// GET /api/forms/deleted
// List soft-deleted campaigns for Admin users with search.
router.get('/deleted', requireAdmin, async (req, res) => {
  try {
    const { search = '' } = req.query;

    let sql = `
      SELECT
        id,
        name,
        brand,
        market,
        brand_market_slug AS brandMarketSlug,
        campaign_slug AS campaignSlug,
        status,
        deleted_at AS deletedAt,
        draft_version AS draftVersion,
        published_version AS publishedVersion,
        created_by AS createdBy,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM forms
      WHERE deleted_at IS NOT NULL
    `;

    const params = [];

    if (search.trim()) {
      sql += `
        AND (
          name LIKE ?
          OR brand LIKE ?
          OR market LIKE ?
          OR campaign_slug LIKE ?
        )
      `;

      const searchValue = `%${search.trim()}%`;
      params.push(searchValue, searchValue, searchValue, searchValue);
    }

    sql += ` ORDER BY updated_at DESC`;

    const [rows] = await db.query(sql, params);

    res.json({
      success: true,
      forms: rows
    });

  } catch (error) {
    console.error('List deleted forms error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve deleted campaigns.'
    });
  }
});


// GET /api/forms/submissions
// Retrieve submissions from all campaigns, including soft-deleted campaigns.
router.get('/submissions', requireAdmin, async (req, res) => {
  console.log('ALL SUBMISSIONS ROUTE HIT');
  try {
    const [rows] = await db.query(`
      SELECT
        s.id,
        s.form_id AS formId,
        s.form_version AS formVersion,
        s.answers,
        s.utm,
        s.created_at AS createdAt,
        f.name AS campaignName,
        f.deleted_at AS campaignDeletedAt,
        fv.definition
      FROM submissions s
      LEFT JOIN forms f
        ON f.id = s.form_id
      LEFT JOIN form_versions fv
        ON fv.form_id = s.form_id
        AND fv.version_number = s.form_version
      ORDER BY s.created_at DESC
    `);

    const submissions = rows.map(row => ({
      ...row,
      answers: parseJson(row.answers),
      utm: parseJson(row.utm),
      definition: parseJson(row.definition),
      campaignDeleted: row.campaignDeletedAt !== null
    }));

    res.json({
      success: true,
      submissions
    });

  } catch (error) {
    console.error('All submissions error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve submissions.'
    });
  }
});


// GET /api/forms/deleted/:id/details
// Admin-only: Retrieve deleted campaign details and version history.
router.get('/deleted/:id/details', requireAdmin, async (req, res) => {
  try {
    // Retrieve deleted campaign details
    const [formRows] = await db.query(`
      SELECT
        id,
        name,
        brand,
        market,
        brand_market_slug AS brandMarketSlug,
        campaign_slug AS campaignSlug,
        status,
        draft_version AS draftVersion,
        published_version AS publishedVersion,
        created_by AS createdBy,
        created_at AS createdAt,
        updated_at AS updatedAt,
        deleted_at AS deletedAt
      FROM forms
      WHERE id = ?
        AND deleted_at IS NOT NULL
      LIMIT 1
    `, [req.params.id]);

    if (!formRows.length) {
      return res.status(404).json({
        success: false,
        message: 'Deleted campaign not found.'
      });
    }

    // Retrieve all saved versions of this campaign
    const [versionRows] = await db.query(`
      SELECT
        version_number AS versionNumber,
        definition,
        created_by AS createdBy,
        created_at AS createdAt
      FROM form_versions
      WHERE form_id = ?
      ORDER BY version_number DESC
    `, [req.params.id]);

    const versions = versionRows.map(version => ({
      ...version,
      definition: parseJson(version.definition)
    }));

    res.json({
      success: true,
      form: formRows[0],
      versions
    });

  } catch (error) {
    console.error('Get deleted campaign details error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve deleted campaign details.'
    });
  }
});


// GET /api/forms/:id
// Retrieve campaign details and its latest draft definition.
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        f.id,
        f.name,
        f.brand,
        f.market,
        f.brand_market_slug AS brandMarketSlug,
        f.campaign_slug AS campaignSlug,
        f.status,
        f.draft_version AS draftVersion,
        f.published_version AS publishedVersion,
        fv.definition
        FROM forms f
        LEFT JOIN form_versions fv
        ON fv.form_id = f.id
        AND fv.version_number = f.draft_version
        WHERE f.id = ?
        AND f.deleted_at IS NULL
        LIMIT 1
    `, [req.params.id]);

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    const form = rows[0];
    form.definition = parseJson(form.definition);

    res.json({ success: true, form });
  } catch (error) {
    console.error('Get form error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to retrieve campaign.' });
  }
});

// POST /api/forms/banner
// Admin-only campaign banner upload.
router.post('/banner', requireAdmin, (req, res) => {
  bannerUpload.single('banner')(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'Banner image must not exceed 5 MB.'
          });
        }

        return res.status(400).json({
          success: false,
          message: 'Unable to upload banner image.'
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message || 'Invalid banner image.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a banner image.'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Banner uploaded successfully.',
      bannerUrl: `/uploads/campaign-banners/${req.file.filename}`
    });
  });
});

// POST /api/forms
// Create a new campaign and its first draft version.
router.post('/', async (req, res) => {
  const validationError = validateCampaign(req.body);

  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const {
    name,
    brand,
    market,
    brandMarketSlug,
    campaignSlug,
    definition
  } = req.body;

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const formId = randomUUID();

    await connection.query(`
      INSERT INTO forms (
        id, name, brand, market, brand_market_slug,
        campaign_slug, status, draft_version, created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, 'draft', 1, ?)
    `, [
      formId,
      name.trim(),
      brand.trim(),
      market.trim(),
      brandMarketSlug.trim(),
      campaignSlug.trim(),
      req.auth.userId
    ]);

    await connection.query(`
      INSERT INTO form_versions (
        form_id, version_number, definition, created_by
      )
      VALUES (?, 1, ?, ?)
    `, [
      formId,
      JSON.stringify(definition),
      req.auth.userId
    ]);

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Campaign draft created.',
      formId,
      draftVersion: 1
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error('Create form error:', error.message);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A campaign with this unique value already exists.'
      });
    }

    res.status(500).json({ success: false, message: 'Unable to create campaign.' });
  } finally {
    if (connection) connection.release();
  }
});

// PUT /api/forms/:id/draft
// Save a new draft version.
router.put('/:id/draft', async (req, res) => {
  const validationError = validateCampaign(req.body);

  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const {
    name,
    brand,
    market,
    brandMarketSlug,
    campaignSlug,
    definition
  } = req.body;

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT id, status, draft_version FROM forms WHERE id = ? FOR UPDATE',
      [req.params.id]
    );

    if (!rows.length) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    // if (rows[0].status !== 'draft') {
    //   await connection.rollback();
    //   return res.status(409).json({
    //     success: false,
    //     message: 'Only draft campaigns can be edited through this endpoint.'
    //   });
    // }

    const nextVersion = (rows[0].draft_version || 0) + 1;

    await connection.query(`
      INSERT INTO form_versions (
        form_id, version_number, definition, created_by
      )
      VALUES (?, ?, ?, ?)
    `, [
      req.params.id,
      nextVersion,
      JSON.stringify(definition),
      req.auth.userId
    ]);

    await connection.query(`
      UPDATE forms
      SET
        name = ?,
        brand = ?,
        market = ?,
        brand_market_slug = ?,
        campaign_slug = ?,
        draft_version = ?
      WHERE id = ?
    `, [
      name.trim(),
      brand.trim(),
      market.trim(),
      brandMarketSlug.trim(),
      campaignSlug.trim(),
      nextVersion,
      req.params.id
    ]);

    await connection.commit();

    res.json({
      success: true,
      message: 'Draft saved successfully.',
      formId: req.params.id,
      draftVersion: nextVersion
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error('Save draft error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to save draft.' });
  } finally {
    if (connection) connection.release();
  }
});

// POST /api/forms/:id/publish
// Admin only.
router.post('/:id/publish', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(`
      UPDATE forms
      SET
        status = 'published',
        published_version = draft_version
      WHERE id = ?
        AND draft_version IS NOT NULL
        AND status <> 'archived'
    `, [req.params.id]);

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found or cannot be published.'
      });
    }

    res.json({ success: true, message: 'Campaign published successfully.' });
  } catch (error) {
    console.error('Publish form error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to publish campaign.' });
  }
});


// POST /api/forms/:id/archive
// Admin only.
router.post('/:id/archive', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(`
      UPDATE forms
      SET status = 'archived'
      WHERE id = ?
        AND deleted_at IS NULL
        AND status <> 'archived'
    `, [req.params.id]);

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found or already archived.'
      });
    }

    res.json({
      success: true,
      message: 'Campaign archived successfully.'
    });

  } catch (error) {
    console.error('Archive form error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to archive campaign.'
    });
  }
});

// POST /api/forms/:id/unarchive
// Admin only.
router.post('/:id/unarchive', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(`
      UPDATE forms
      SET status = 'draft'
      WHERE id = ?
        AND deleted_at IS NULL
        AND status = 'archived'
    `, [req.params.id]);

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Archived campaign not found.'
      });
    }

    res.json({
      success: true,
      message: 'Campaign restored successfully as draft.'
    });

  } catch (error) {
    console.error('Unarchive form error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to restore archived campaign.'
    });
  }
});

// POST /api/forms/:id/archive
// Admin only.
  router.post('/:id/archive', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(
      "UPDATE forms SET status = 'archived' WHERE id = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    res.json({ success: true, message: 'Campaign archived successfully.' });
  } catch (error) {
    console.error('Archive form error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to archive campaign.' });
  }
});

// POST /api/forms/:id/delete
// Admin-only soft delete. Retains submissions and form history.
router.post('/:id/delete', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(
      `UPDATE forms
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE id = ?
       AND deleted_at IS NULL`,
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found or already deleted.'
      });
    }

    res.json({
      success: true,
      message: 'Campaign deleted successfully.'
    });

  } catch (error) {
    console.error('Soft delete form error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to delete campaign.'
    });
  }
});


// POST /api/forms/:id/restore
// Admin-only restore of a soft-deleted campaign.
router.post('/:id/restore', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query(
      `UPDATE forms
       SET deleted_at = NULL
       WHERE id = ?
       AND deleted_at IS NOT NULL`,
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found or is already active.'
      });
    }

    res.json({
      success: true,
      message: 'Campaign restored successfully.'
    });

  } catch (error) {
    console.error('Restore form error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to restore campaign.'
    });
  }
});


// GET /api/forms/:id/versions
// Retrieve complete version history for active or deleted campaigns.
router.get('/:id/versions', requireAdmin, async (req, res) => {
  try {
    const [formRows] = await db.query(`
      SELECT
        id,
        name,
        brand,
        market,
        status,
        deleted_at AS deletedAt
      FROM forms
      WHERE id = ?
      LIMIT 1
    `, [req.params.id]);

    if (!formRows.length) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found.'
      });
    }

    const [versionRows] = await db.query(`
      SELECT
        version_number AS versionNumber,
        definition,
        created_by AS createdBy,
        created_at AS createdAt
      FROM form_versions
      WHERE form_id = ?
      ORDER BY version_number DESC
    `, [req.params.id]);

    const versions = versionRows.map(version => ({
      ...version,
      definition: parseJson(version.definition)
    }));

    res.json({
      success: true,
      form: formRows[0],
      versions
    });

  } catch (error) {
    console.error('Get campaign version history error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve campaign version history.'
    });
  }
});


// GET /api/forms/:id/submissions
// Submissions details for admin users. Admin only.

router.get('/:id/submissions', async (req, res) => {
  try {
    const [formRows] = await db.query(
      'SELECT id FROM forms WHERE id = ?',
      [req.params.id]
    );

    if (!formRows.length) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found.'
      });
    }

    const [rows] = await db.query(`
      SELECT
        s.id,
        s.form_id AS formId,
        s.form_version AS formVersion,
        s.answers,
        s.utm,
        s.created_at AS createdAt,
        fv.definition
      FROM submissions s
      LEFT JOIN form_versions fv
        ON fv.form_id = s.form_id
        AND fv.version_number = s.form_version
      WHERE s.form_id = ?
      ORDER BY s.created_at DESC
    `, [req.params.id]);

    const submissions = rows.map(row => ({
      ...row,
      answers: parseJson(row.answers),
      utm: parseJson(row.utm),
      definition: parseJson(row.definition)
    }));

    res.json({
      success: true,
      submissions
    });

  } catch (error) {
    console.error('Submissions error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve submissions.'
    });
  }
});

module.exports = router;