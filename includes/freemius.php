<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Freemius: an optional opt-in only, through the small client in vendor/fs-lite instead of the full SDK. It talks only
// to Freemius (wp.freemius.com, api.freemius.com) and sends nothing about the site before "Allow & Continue".
// Loaded by softicon-document-viewer.php and by uninstall.php, which WordPress runs instead of an uninstall hook.
if ( ! class_exists( 'ALDV_Document_Viewer\fs_lite' ) ) {
	require_once dirname( __DIR__ ) . '/vendor/fs-lite/fs-lite.php';
}

if ( ! function_exists( 'softicon_document_viewer_fs' ) ) {
	/**
	 * The Freemius opt-in client.
	 *
	 * @return ALDV_Document_Viewer\fs_lite
	 */
	function softicon_document_viewer_fs() {
		global $softicon_document_viewer_fs;

		if ( ! isset( $softicon_document_viewer_fs ) ) {
			$softicon_document_viewer_fs = new ALDV_Document_Viewer\fs_lite(
				dirname( __DIR__ ) . '/softicon-document-viewer.php',
				array(
					'id'         => '48552',
					'slug'       => 'softicon-document-viewer',
					'public_key' => 'pk_70f956f6b2027b5b6c6dc0fa34234',
					// the dashboard (includes/class-dashboard.php); the opt-in screen is '<page>-opt-in', Skip goes on to the dashboard
					'page'       => 'softicon-document-viewer',
					'icon'       => plugins_url( 'assets/images/icon-128x128.png', __DIR__ ),
				)
			);
		}

		return $softicon_document_viewer_fs;
	}

	softicon_document_viewer_fs();
	do_action( 'softicon_document_viewer_fs_loaded' );
}
