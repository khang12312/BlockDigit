const sql = require('mssql');

const config = {
  user: 'sa',
  password: 'BlockDigit121',
  server: 'localhost\\SQLEXPRESS',
  database: 'blockdigit_wallet',
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

(async () => {
  try {
    const pool = await sql.connect(config);
    
    // Get CHECK constraint definition
    const result = await pool.request().query(`
      SELECT 
        cc.CONSTRAINT_NAME,
        cc.CHECK_CLAUSE
      FROM INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
      WHERE cc.TABLE_NAME = 'kyc_documents'
        AND cc.CONSTRAINT_NAME LIKE '%document_type%'
    `);
    
    console.log('CHECK Constraint:', JSON.stringify(result.recordset, null, 2));
    
    // Also try to get allowed values if it's an IN constraint
    if (result.recordset.length > 0) {
      const checkClause = result.recordset[0].CHECK_CLAUSE;
      console.log('\nCHECK Clause:', checkClause);
      
      // Extract values if it's an IN clause
      const match = checkClause.match(/IN\s*\(([^)]+)\)/i);
      if (match) {
        const values = match[1].split(',').map(v => v.trim().replace(/'/g, ''));
        console.log('\nAllowed values:', values);
      }
    }
    
    await pool.close();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
})();
