<?php
namespace ALDV_Document_Viewer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// The Statistics tables: opens and downloads per document, page it is on and day, and the documents' names; and the
// counters of the limits per visitor address (Stats::hit()). Made
// with dbDelta when the version option is older (on the next admin page after an update, and before the first count).
// SoftIcon Document Viewer Pro uses the same two tables and adds its own; uninstall.php removes them when neither
// plugin is left.
class Database {

	const VERSION = '2';
	const OPTION  = 'aldv_db';
	const TABLES  = array( 'stats', 'docs', 'hits' );

	public static function table( $name ) {
		global $wpdb;
		return $wpdb->prefix . 'aldv_' . $name;
	}

	// the tables exist and are up to date
	public static function ready() {
		return self::VERSION === get_option( self::OPTION );
	}

	public static function upgrade() {
		if ( self::ready() ) {
			return;
		}
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$charset = $wpdb->get_charset_collate();

		// one row per document, page it is on and day; no visitor, address or cookie. pages: SoftIcon Document Viewer Pro
		dbDelta(
			'CREATE TABLE ' . self::table( 'stats' ) . " (
  doc varchar(24) NOT NULL,
  post_id bigint(20) unsigned NOT NULL DEFAULT 0,
  day date NOT NULL,
  views int(10) unsigned NOT NULL DEFAULT 0,
  pages int(10) unsigned NOT NULL DEFAULT 0,
  downloads int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY  (doc,post_id,day),
  KEY day (day)
) $charset;"
		);

		dbDelta(
			'CREATE TABLE ' . self::table( 'docs' ) . " (
  doc varchar(24) NOT NULL,
  title varchar(255) NOT NULL DEFAULT '',
  ext varchar(8) NOT NULL DEFAULT '',
  PRIMARY KEY  (doc)
) $charset;"
		);

		// from 1.8.0: a counter per key (a hashed visitor address, a document) until a time (unix seconds)
		dbDelta(
			'CREATE TABLE ' . self::table( 'hits' ) . " (
  name varchar(64) NOT NULL,
  hits int(10) unsigned NOT NULL DEFAULT 0,
  expires int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY  (name),
  KEY expires (expires)
) $charset;"
		);

		update_option( self::OPTION, self::VERSION );
	}
}
