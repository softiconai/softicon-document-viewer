<?php
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

// the Freemius opt-in: WordPress runs this file instead of fs-lite's uninstall hook, so it is called here. It tells
// Freemius about the uninstall only if the admin opted in, or chose a reason when deactivating, then removes its option.
require_once __DIR__ . '/includes/freemius.php';

// each site of a network has its own opt-in and review answer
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
	// the dashboard's review request; the documents under All Documents stay, like the blocks in posts
	delete_option( 'aldv_review' );
	if ( $aldv_site ) {
		restore_current_blog();
	}
}
