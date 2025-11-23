/**
 * Add missing columns to mining_packages table
 * Adds: package_type, milestone_rewards, annual_roi_percentage
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../models/sequelize');
const { DataTypes } = require('sequelize');

async function addColumns() {
  try {
    console.log('🔍 Connecting to SQL Server...');
    await db.sequelize.authenticate();
    console.log('✅ Connected to SQL Server\n');

    const queryInterface = db.sequelize.getQueryInterface();

    // Check if columns exist and add them if they don't
    const tableName = 'mining_packages';
    
    console.log('📋 Checking mining_packages table structure...\n');

    // Get existing columns
    const tableDescription = await queryInterface.describeTable(tableName);
    const existingColumns = Object.keys(tableDescription);

    console.log('Existing columns:', existingColumns.join(', '), '\n');

    // Add package_type if it doesn't exist
    if (!existingColumns.includes('package_type')) {
      console.log('➕ Adding package_type column...');
      await queryInterface.addColumn(tableName, 'package_type', {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'standard'
      });
      console.log('✅ Added package_type column\n');
    } else {
      console.log('✓ package_type column already exists\n');
    }

    // Add milestone_rewards if it doesn't exist
    if (!existingColumns.includes('milestone_rewards')) {
      console.log('➕ Adding milestone_rewards column...');
      await queryInterface.addColumn(tableName, 'milestone_rewards', {
        type: DataTypes.TEXT,
        allowNull: true
      });
      console.log('✅ Added milestone_rewards column\n');
    } else {
      console.log('✓ milestone_rewards column already exists\n');
    }

    // Add annual_roi_percentage if it doesn't exist
    if (!existingColumns.includes('annual_roi_percentage')) {
      console.log('➕ Adding annual_roi_percentage column...');
      await queryInterface.addColumn(tableName, 'annual_roi_percentage', {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: true
      });
      console.log('✅ Added annual_roi_percentage column\n');
    } else {
      console.log('✓ annual_roi_percentage column already exists\n');
    }

    // Add index on package_type if it doesn't exist
    try {
      // Check if index already exists
      const indexes = await queryInterface.showIndex(tableName);
      const indexExists = indexes.some(idx => idx.name === 'mining_packages_package_type');
      
      if (!indexExists) {
        console.log('📊 Adding index on package_type...');
        await queryInterface.addIndex(tableName, ['package_type'], {
          name: 'mining_packages_package_type'
        });
        console.log('✅ Added package_type index\n');
      } else {
        console.log('✓ package_type index already exists\n');
      }
    } catch (error) {
      if (error.message.includes('already exists') || error.message.includes('duplicate') || error.message.includes('IX_')) {
        console.log('✓ package_type index already exists\n');
      } else {
        console.log('⚠️  Could not add index (may already exist):', error.message);
      }
    }

    console.log('╔════════════════════════════════════════════════════════╗');
    console.log('║   ✅ COLUMNS ADDED SUCCESSFULLY                        ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    await db.sequelize.close();
    process.exit(0);

  } catch (error) {
    console.error('❌ Error adding columns:', error.message);
    console.error(error);
    process.exit(1);
  }
}

// Run
addColumns();
