<?php
/**
 * Plugin Name: SoftIcon Document Viewer – Embed PDF, Word & Excel Files
 * Description: A block that shows PDF, Word, Excel and CSV files right on the page. The files open in the visitor's browser, no Google or Microsoft viewer needed.
 * Version: 1.8.1
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * Author: softiconai
 * Author URI: https://profiles.wordpress.org/softiconai/
 * License: GPLv3 or later
 * License URI: https://www.gnu.org/licenses/gpl-3.0.html
 * Text Domain: softicon-document-viewer
 * Domain Path: /languages
 *
 * @package SoftIcon_Document_Viewer
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( function_exists( 'softicon_document_viewer_fs' ) ) {
	// SoftIcon Document Viewer Pro (or another copy) is already loaded; activating this one switches the other off.
	// Everything else sits in the else branch, so a second copy never declares a function or class twice.
	register_activation_hook(
		__FILE__,
		function () {
			foreach ( array( 'softicon-document-viewer/softicon-document-viewer.php', 'softicon-document-viewer-pro/softicon-document-viewer.php' ) as $aldv_plugin ) {
				if ( plugin_basename( __FILE__ ) !== $aldv_plugin && is_plugin_active( $aldv_plugin ) ) {
					deactivate_plugins( $aldv_plugin );
				}
			}
		}
	);
} else {
	define( 'ALDV_PLUGIN_VERSION', '1.8.1' );
	define( 'ALDV_PLUGIN_PATH', plugin_dir_path( __FILE__ ) );
	define( 'ALDV_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

	require_once ALDV_PLUGIN_PATH . 'includes/freemius.php';
	require_once ALDV_PLUGIN_PATH . 'includes/class-block.php';
	require_once ALDV_PLUGIN_PATH . 'includes/class-shortcode.php';
	require_once ALDV_PLUGIN_PATH . 'includes/class-dashboard.php';
	require_once ALDV_PLUGIN_PATH . 'includes/class-database.php';
	require_once ALDV_PLUGIN_PATH . 'includes/class-stats.php';
	require_once ALDV_PLUGIN_PATH . 'includes/class-library.php';

	new ALDV_Document_Viewer\Block();
	// the shortcode for the Classic Editor and page builders, and the Document Viewer menu
	new ALDV_Document_Viewer\Shortcode();
	// the Document Library block and shortcode, and the opens and downloads of each document
	new ALDV_Document_Viewer\Library();
	new ALDV_Document_Viewer\Stats();
	add_action( 'rest_api_init', array( 'ALDV_Document_Viewer\Dashboard', 'routes' ) );
	if ( is_admin() ) {
		new ALDV_Document_Viewer\Dashboard();
	}

	// add-ons hook in here
	do_action( 'aldv_loaded' );
}
