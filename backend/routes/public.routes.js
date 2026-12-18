const express = require('express');
const crypto = require('crypto');
const db = require('../config/db');

const router = express.Router();

// Convert MySQL JSON values into JavaScript objects when needed.
function parseDefinition(value) {
  if (typeof value === 'string') {
    return JSON.parse(value);
  }

  return value;
}

// Find a campaign that has been published.
async function getPublishedForm(brandMarketSlug, campaignSlug) {
  const [rows] = await db.execute(
    `SELECT
       f.id,
       f.name,
       f.brand,
       f.market,
       f.brand_market_slug AS brandMarketSlug,
       f.campaign_slug AS campaignSlug,
       f.status,
       f.published_version AS publishedVersion,
       fv.definition
     FROM forms f
     INNER JOIN form_versions fv
       ON fv.form_id = f.id
       AND fv.version_number = f.published_version
     WHERE f.brand_market_slug = ?
       AND f.campaign_slug = ?
       AND f.status = 'published'
     LIMIT 1`,
    [brandMarketSlug, campaignSlug]
  );

  if (!rows.length) {
    return null;
  }

  return {
    ...rows[0],
    definition: parseDefinition(rows[0].definition)
  };
}

// GET: Fetch a published campaign for public viewing.
router.get('/forms/:brandMarketSlug/:campaignSlug', async (req, res) => {
  try {
    const { brandMarketSlug, campaignSlug } = req.params;

    const form = await getPublishedForm(
      brandMarketSlug,
      campaignSlug
    );

    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Published campaign not found.'
      });
    }

    return res.json({
      success: true,
      form
    });
  } catch (error) {
    console.error('Public form loading error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to load this campaign.'
    });
  }
});

// POST: Validate and save a public campaign submission.
router.post(
  '/forms/:brandMarketSlug/:campaignSlug/submissions',
  async (req, res) => {
    try {
      const { brandMarketSlug, campaignSlug } = req.params;
      const { answers, utm } = req.body;

      const form = await getPublishedForm(
        brandMarketSlug,
        campaignSlug
      );

      if (!form) {
        return res.status(404).json({
          success: false,
          message: 'Published campaign not found.'
        });
      }

      if (
        !answers ||
        typeof answers !== 'object' ||
        Array.isArray(answers)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Please provide valid form answers.'
        });
      }

      const fields = form.definition?.fields || [];

      if (!Array.isArray(fields)) {
        return res.status(500).json({
          success: false,
          message: 'Campaign form configuration is invalid.'
        });
      }

      const cleanAnswers = {};

      for (const field of fields) {
        const value = answers[field.id];

        const isEmpty =
          value === undefined ||
          value === null ||
          value === '' ||
          (Array.isArray(value) && value.length === 0);

        if (field.required && isEmpty) {
          return res.status(400).json({
            success: false,
            message: `${field.label} is required.`
          });
        }

        if (isEmpty) {
          continue;
        }

        // Consent must be explicitly accepted.
        if (
          field.type === 'consent checkbox' &&
          value !== true
        ) {
          return res.status(400).json({
            success: false,
            message: 'Please accept the consent statement.'
          });
        }

        // Validate dropdown and radio selections.
        if (
          field.type === 'dropdown' ||
          field.type === 'radio'
        ) {
          const allowedValues = (field.options || [])
            .map(option => String(option.value));

          if (!allowedValues.includes(String(value))) {
            return res.status(400).json({
              success: false,
              message: `Invalid selection for ${field.label}.`
            });
          }
        }

        // Validate checkbox selections.
        if (field.type === 'checkbox') {
          if (!Array.isArray(value)) {
            return res.status(400).json({
              success: false,
              message: `Invalid selection for ${field.label}.`
            });
          }

          const allowedValues = (field.options || [])
            .map(option => String(option.value));

          const invalidOption = value.some(
            item => !allowedValues.includes(String(item))
          );

          if (invalidOption) {
            return res.status(400).json({
              success: false,
              message: `Invalid selection for ${field.label}.`
            });
          }
        }

        // Validate text-based answers.
        if (
          ['text', 'email', 'mobile', 'textarea', 'date']
            .includes(field.type)
        ) {
          if (typeof value !== 'string' || value.length > 5000) {
            return res.status(400).json({
              success: false,
              message: `Invalid value for ${field.label}.`
            });
          }

          if (
            field.type === 'email' &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
          ) {
            return res.status(400).json({
              success: false,
              message: `Please enter a valid email address.`
            });
          }
        }

        cleanAnswers[field.id] = value;
      }

      
      // Keep only standard UTM tracking values.
      const cleanUtm = {};

      if (utm && typeof utm === 'object' && !Array.isArray(utm)) {
        for (const key of [
          'utm_source',
          'utm_medium',
          'utm_campaign',
          'utm_term',
          'utm_content'
        ]) {
          if (typeof utm[key] === 'string') {
            cleanUtm[key] = utm[key].trim().slice(0, 255);
          }
        }
      }


      const submissionId = crypto.randomUUID();

      await db.execute(
        `INSERT INTO submissions
          (id, form_id, form_version, answers, utm)
         VALUES (?, ?, ?, ?, ?)`,
        [
          submissionId,
          form.id,
          form.publishedVersion,
          JSON.stringify(cleanAnswers),
          Object.keys(cleanUtm).length
            ? JSON.stringify(cleanUtm)
            : null
        ]
      );

      return res.status(201).json({
        success: true,
        message: form.definition?.thankYouMessage ||
          'Thank you! Your response has been submitted.',
        submissionId,
        receivedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Public form submission error:', error.message);

      return res.status(500).json({
        success: false,
        message: 'Unable to submit your response. Please try again.'
      });
    }
  }
);

module.exports = router;