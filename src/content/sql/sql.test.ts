import { describe, expect, it } from 'vitest';
import { compareResults } from './compare';
import { convertMySqlDump, mysqlToSqlite, mysqlWarnings, splitStatements } from './mysql';

describe('splitStatements', () => {
  it('splits at the delimiter, keeping versioned comments and converting MySQL strings', () => {
    const sql = [
      '/*!40101 SET NAMES utf8 */;',
      "-- a comment; with a semicolon",
      "INSERT INTO `t` VALUES (1,'It\\'s','a\\\\b','say \"hi\"','50\\%'),(2,\"dbl\",NULL,'','');",
      '# hash comment',
      'DELIMITER ;;',
      'CREATE FUNCTION f() RETURNS int BEGIN RETURN 1; END ;;',
      'DELIMITER ;',
      '/*!50001 CREATE VIEW `v` AS SELECT 1 */;',
    ].join('\n');
    expect(splitStatements(sql)).toEqual([
      'SET NAMES utf8',
      "INSERT INTO `t` VALUES (1,'It''s','a\\b','say \"hi\"','50\\%'),(2,'dbl',NULL,'','')",
      'CREATE FUNCTION f() RETURNS int BEGIN RETURN 1; END',
      'CREATE VIEW `v` AS SELECT 1',
    ]);
  });
});

describe('convertMySqlDump', () => {
  it('converts tables, keys and views, and reports routines it drops', () => {
    const dump = `
CREATE DATABASE IF NOT EXISTS \`atlas\`;
USE \`atlas\`;
CREATE TABLE \`works\` (
  \`work_id\` int unsigned NOT NULL AUTO_INCREMENT,
  \`name\` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL COMMENT 'title, as shown',
  \`kind\` enum('oil','print') DEFAULT 'oil',
  \`museum_id\` int DEFAULT NULL,
  PRIMARY KEY (\`work_id\`),
  UNIQUE KEY \`uq_name\` (\`name\`(50)),
  KEY \`museum_id\` (\`museum_id\`),
  CONSTRAINT \`works_ibfk_1\` FOREIGN KEY (\`museum_id\`) REFERENCES \`museums\` (\`museum_id\`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4;
LOCK TABLES \`works\` WRITE;
/*!40000 ALTER TABLE \`works\` DISABLE KEYS */;
INSERT INTO \`works\` VALUES (1,'Daubigny\\'s Garden','oil',NULL);
UNLOCK TABLES;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=\`root\`@\`localhost\` SQL SECURITY DEFINER */
/*!50001 VIEW \`named\` AS select \`works\`.\`name\` AS \`name\` from \`works\` */;
DELIMITER ;;
CREATE DEFINER=\`root\`@\`localhost\` FUNCTION \`dayname_to_integer\`(d VARCHAR(10)) RETURNS int
BEGIN RETURN 1; END ;;
DELIMITER ;
`;
    const result = convertMySqlDump(dump);
    expect(result.tables).toEqual(['works']);
    expect(result.views).toEqual(['named']);
    expect(result.dropped).toEqual(['function dayname_to_integer']);
    expect(result.statements).toEqual([
      'CREATE TABLE `works` (\n  `work_id` int NOT NULL,\n  `name` varchar(120) DEFAULT NULL,\n  `kind` TEXT DEFAULT \'oil\',\n  `museum_id` int DEFAULT NULL,\n  PRIMARY KEY (`work_id`),\n  CONSTRAINT `works_ibfk_1` FOREIGN KEY (`museum_id`) REFERENCES `museums` (`museum_id`)\n)',
      'CREATE UNIQUE INDEX IF NOT EXISTS `works_uq_name` ON `works` (`name`)',
      'CREATE INDEX IF NOT EXISTS `works_museum_id` ON `works` (`museum_id`)',
      "INSERT INTO `works` VALUES (1,'Daubigny''s Garden','oil',NULL)",
      'DROP VIEW IF EXISTS `named`',
      'CREATE VIEW `named` AS select `works`.`name` AS `name` from `works`',
    ]);
  });
});

describe("students' MySQL", () => {
  it('rewrites what SQLite reads differently', () => {
    expect(mysqlToSqlite('CREATE TEMPORARY TABLE t AS (\n  SELECT 1\n);\nSELECT * FROM t;')).toBe('CREATE TEMPORARY TABLE t AS SELECT 1;\nSELECT * FROM t');
    expect(mysqlToSqlite('USE atlas; SHOW TABLES;')).toContain("FROM sqlite_schema WHERE type IN ('table', 'view')");
    expect(mysqlToSqlite('DESCRIBE `works`')).toContain("FROM pragma_table_info('works')");
    expect(mysqlToSqlite('SELECT "Baroque" AS style')).toBe("SELECT 'Baroque' AS style");
  });

  it('warns about what the browser can’t run', () => {
    expect(mysqlWarnings('SET @x := 1; CALL p(); SELECT NOW() - INTERVAL 1 DAY')).toEqual(['CALL', 'variables', 'INTERVAL']);
    expect(mysqlWarnings('SELECT 1')).toEqual([]);
  });
});

describe('compareResults', () => {
  const expected = { columns: ['name', 'avg'], rows: [['A', 1.234], ['B', 2], ['B', 2]] };

  it('ignores row order and column names, compares numbers as numbers', () => {
    expect(compareResults({ columns: ['x', 'y'], rows: [['B', 2], ['A', 1.234], ['B', '2']] }, expected)).toEqual({ ok: true });
    expect(compareResults({ columns: ['x', 'y'], rows: [['A', 1.23], ['B', 2], ['B', 2]] }, expected, { tolerance: 0.01 })).toEqual({ ok: true });
    // Within the tolerance, also across rounding boundaries (241 vs 240.56).
    const rounded = { columns: ['w', 'avg'], rows: [[1, 241], [2, 288], [3, 444]] };
    expect(compareResults({ columns: ['w', 'avg'], rows: [[3, 444.4], [1, 240.56], [2, 288.33]] }, rounded, { tolerance: 0.5 })).toEqual({ ok: true });
    expect(compareResults({ columns: ['w', 'avg'], rows: [[3, 445], [1, 240.56], [2, 288.33]] }, rounded, { tolerance: 0.5 })).toMatchObject({ missing: [[3, 444]], extra: [[3, 445]] });
  });

  it('shows missing and extra rows, column count and order differences', () => {
    expect(compareResults({ columns: ['x', 'y'], rows: [['A', 1.234], ['B', 2], ['C', 3]] }, expected)).toEqual({ ok: false, reason: 'rows', expectedRows: 3, actualRows: 3, missing: [['B', 2]], extra: [['C', 3]] });
    expect(compareResults({ columns: ['x'], rows: [] }, expected)).toMatchObject({ ok: false, reason: 'columns', expected: 2, actual: 1 });
    expect(compareResults({ columns: ['x', 'y'], rows: [['B', 2], ['A', 1.234], ['B', 2]] }, expected, { ordered: true })).toMatchObject({ ok: false, reason: 'rows', firstDifference: 0 });
  });

  it('matches columns by name when asked', () => {
    expect(compareResults({ columns: ['AVG', 'Name'], rows: [[1.234, 'A'], [2, 'B'], [2, 'B']] }, expected, { columns: 'names' })).toEqual({ ok: true });
    expect(compareResults({ columns: ['avg', 'title'], rows: [] }, expected, { columns: 'names' })).toMatchObject({ reason: 'columns', missingNames: ['name'] });
  });
});
