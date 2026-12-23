<?php
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

// the Freemius opt-in: WordPress runs this file instead of fs-lite's uninstall hook, so it is called here. It tells
// Freemius about the uninstall only if the admin opted in, or chose a reason when deactivating, then removes its option.
require_once __DIR__ . '/includes/freemius.php';

// SoftIcon Document Viewer Pro uses the same statistics; while it is installed, the data stays for it
$aldv_keep_data = file_exists( WP_PLUGIN_DIR . '/softicon-document-viewer-pro/softicon-document-viewer.php' );

// each site of a network has its own opt-in, review answer and statistics
$aldv_sites = is_multisite() ? get_sites(
	array(
		'fields' => 'ids',
		'number' => 0,
	)
) : array( 0 );
foreach ( $aldv_sites as $aldv_site ) {
	if ( $aldv_site ) {
		switch_to_blog( $aldv_site );
	}
	ALDV_Document_Viewer\fs_lite::uninstall();
	// the dashboard's review request and the plans read from Freemius; the documents under All Documents stay, like the blocks in posts
	delete_option( 'aldv_review' );
	delete_transient( 'aldv_freemius' );

	if ( ! $aldv_keep_data ) {
		global $wpdb;
		// the opens and downloads, the documents' names and the counters of the limits per visitor address
		foreach ( array( 'stats', 'docs', 'hits' ) as $aldv_table ) {
			$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $wpdb->prefix . 'aldv_' . $aldv_table ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange -- removes this plugin's own table on uninstall
		}
		delete_option( 'aldv_db' );
		// left by SoftIcon Document Viewer Pro, if it was used before: the pages read, the leads, its settings and the
		// marks of its hidden files
		foreach ( array( 'pages', 'leads' ) as $aldv_table ) {
			$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $wpdb->prefix . 'aldv_' . $aldv_table ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange -- removes this plugin's own table on uninstall
		}
		foreach ( array( 'aldv_pro_db', 'aldv_pro_settings', 'aldv_pro_hidden' ) as $aldv_option ) {
			delete_option( $aldv_option );
		}
		foreach ( array( '_aldv_hidden', '_aldv_hidden_files', '_aldv_hidden_docs' ) as $aldv_key ) {
			delete_post_meta_by_key( $aldv_key );
		}
		// its document categories (the documents themselves stay); the taxonomy is not registered while uninstalling
		register_taxonomy( 'aldv_category', 'aldv_document' );
		foreach ( (array) get_terms(
			array(
				'taxonomy'   => 'aldv_category',
				'hide_empty' => false,
				'fields'     => 'ids',
			)
		) as $aldv_term ) {
			wp_delete_term( $aldv_term, 'aldv_category' );
		}
	}

	if ( $aldv_site ) {
		restore_current_blog();
	}
}
