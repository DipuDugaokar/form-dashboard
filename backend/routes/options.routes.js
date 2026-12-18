
const express = require('express');
const { randomUUID } = require('crypto');
const db = require('../config/db');
const {
  requireAuth,
  requireAdmin
} = require('../middleware/auth.middleware');

const router = express.Router();

// All options APIs require login.
router.use(requireAuth);

// GET /api/options
// Admins can see all options. Editors can see active options only.
router.get('/', async (req, res) => {
  try {
    const isAdmin = req.auth.role === 'Admin';

    const [brands] = await db.query(
      `SELECT id, name, is_active AS isActive
       FROM brands
       ${isAdmin ? '' : 'WHERE is_active = 1'}
       ORDER BY name`
    );

    const [markets] = await db.query(
      `SELECT id, name, is_active AS isActive
       FROM markets
       ${isAdmin ? '' : 'WHERE is_active = 1'}
       ORDER BY name`
    );

    res.json({
      success: true,
      brands,
      markets
    });
  } catch (error) {
    console.error('Get options error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve Brand and Market options.'
    });
  }
});

// Admin-only routes below this point.
router.use(requireAdmin);

// Create a Brand or Market.
router.post('/:type', async (req, res) => {
  const table = req.params.type === 'brands'
    ? 'brands'
    : req.params.type === 'markets'
      ? 'markets'
      : null;

  if (!table) {
    return res.status(400).json({
      success: false,
      message: 'Invalid option type.'
    });
  }

  const name = typeof req.body.name === 'string'
    ? req.body.name.trim()
    : '';

  if (!name || name.length > 100) {
    return res.status(400).json({
      success: false,
      message: 'Name is required and must be 100 characters or fewer.'
    });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO ${table} (id, name, is_active)
       VALUES (?, ?, 1)`,
      [randomUUID(), name]
    );

    res.status(201).json({
      success: true,
      message: 'Option created successfully.'
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'This option already exists.'
      });
    }

    console.error('Create option error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to create option.'
    });
  }
});

// Rename a Brand or Market.
router.put('/:type/:id', async (req, res) => {
  const table = req.params.type === 'brands'
    ? 'brands'
    : req.params.type === 'markets'
      ? 'markets'
      : null;

  if (!table) {
    return res.status(400).json({
      success: false,
      message: 'Invalid option type.'
    });
  }

  const name = typeof req.body.name === 'string'
    ? req.body.name.trim()
    : '';

  if (!name || name.length > 100) {
    return res.status(400).json({
      success: false,
      message: 'Name is required and must be 100 characters or fewer.'
    });
  }

    try {
        const column = table === 'brands' ? 'brand' : 'market';

        // Check whether the option exists.
        const [[existingOption]] = await db.query(
            `SELECT name FROM ${table} WHERE id = ?`,
            [req.params.id]
        );

        if (!existingOption) {
            return res.status(404).json({
            success: false,
            message: 'Option not found.'
            });
        }

        // Prevent renaming options already used by campaigns.
        if (existingOption.name !== name) {
            const [[usage]] = await db.query(
            `SELECT COUNT(*) AS usageCount
            FROM forms
            WHERE ${column} = ?`,
            [existingOption.name]
            );

            if (Number(usage.usageCount) > 0) {
            return res.status(409).json({
                success: false,
                message: 'This option is already used by campaigns and cannot be renamed.'
            });
            }
        }

        const [result] = await db.query(
            `UPDATE ${table} SET name = ? WHERE id = ?`,
            [name, req.params.id]
        );

        res.json({
            success: true,
            message: 'Option updated successfully.'
        });

        } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
            success: false,
            message: 'An option with this name already exists.'
            });
        }

        console.error('Update option error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to update option.'
        });
    }
});

// Activate or deactivate a Brand or Market.
// Options are never physically deleted.
router.patch('/:type/:id/status', async (req, res) => {
  const table = req.params.type === 'brands'
    ? 'brands'
    : req.params.type === 'markets'
      ? 'markets'
      : null;

  if (!table) {
    return res.status(400).json({
      success: false,
      message: 'Invalid option type.'
    });
  }

  const isActive = req.body.isActive;

  if (typeof isActive !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'isActive must be true or false.'
    });
  }

  try {
    const [result] = await db.query(
      `UPDATE ${table} SET is_active = ? WHERE id = ?`,
      [isActive ? 1 : 0, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Option not found.'
      });
    }

    res.json({
      success: true,
      message: isActive
        ? 'Option activated successfully.'
        : 'Option deactivated successfully.'
    });
  } catch (error) {
    console.error('Change option status error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to change option status.'
    });
  }
});

module.exports = router;
