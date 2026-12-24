<?php
namespace ALDV_Document_Viewer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// The Document Viewer admin page: src/dashboard (React) draws it from config(), each tab a #/route; PHP only adds the menu.
class Dashboard {

	const PAGE = 'softicon-document-viewer';
	const NS   = 'softicon-document-viewer/v1';
	// the review request: when a published document was first seen, and the person's answer
	const REVIEW = 'aldv_review';
	// the Documents tab lists at most this many posts, newest first
	const LIMIT = 200;
	// the shortcode video: Getting started shows it beside the Classic Editor, page builder and theme steps
	const SHORTCODE_VIDEO = 'https://www.youtube.com/watch?v=xHkl9MWn5ZU';
	// the plans and prices read from Freemius for the Pricing and Free vs Pro tabs
	const CACHE = 'aldv_freemius';

	public function __construct() {
		add_action( 'admin_menu', array( $this, 'menu' ), 9 ); // before WordPress adds All Documents under it
		add_action( 'admin_menu', array( $this, 'add_new_menu' ), 11 ); // after All Documents
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( ALDV_PLUGIN_PATH . 'softicon-document-viewer.php' ), array( $this, 'action_links' ) );
		add_filter( 'plugin_row_meta', array( $this, 'row_meta' ), 10, 2 );
	}

	// SoftIcon Document Viewer Pro (a separate plugin with the same files) defines ALDV_IS_PRO; the free plugin never does
	public static function is_pro() {
		return defined( 'ALDV_IS_PRO' ) && ALDV_IS_PRO;
	}

	// SoftIcon Document Viewer Pro installed without an active license: its features stay locked and Pricing shows again
	public static function locked() {
		return self::is_pro() && (bool) apply_filters( 'aldv_pro_locked', false );
	}

	// the Freemius product id and public key, from fs lite (free) or the Freemius SDK (Pro)
	private static function product() {
		$fs = function_exists( 'softicon_document_viewer_fs' ) ? softicon_document_viewer_fs() : null;
		if ( $fs && method_exists( $fs, 'public_key' ) ) {
			return array( (string) $fs->id(), $fs->public_key() );
		}
		if ( $fs && method_exists( $fs, 'get_public_key' ) ) {
			return array( (string) $fs->get_id(), $fs->get_public_key() );
		}
		return null;
	}

	// the public plans and prices; fs lite reads them in the free plugin, the Freemius SDK's plugin scope in Pro
	private static function fetch_pricing() {
		$fs = function_exists( 'softicon_document_viewer_fs' ) ? softicon_document_viewer_fs() : null;
		if ( $fs && method_exists( $fs, 'pricing' ) ) {
			return $fs->pricing();
		}
		if ( $fs && method_exists( $fs, 'get_api_plugin_scope' ) ) {
			$result = $fs->get_api_plugin_scope()->get( 'pricing.json' );
			return is_object( $result ) && isset( $result->plans ) && is_array( $result->plans ) ? $result : null;
		}
		return null;
	}

	/* ----- plans and prices, set in Freemius ----- */

	// kept for 12 hours (1 hour after a failed read); $fetch false only reads what is kept
	public static function freemius( $fetch = true ) {
		$data = get_transient( self::CACHE );
		if ( false === $data && $fetch && ( ! self::is_pro() || self::locked() ) ) {
			$data = self::parse( self::fetch_pricing() );
			// no paid plan yet (plans not released in Freemius): ask again within the hour
			set_transient( self::CACHE, $data, $data['error'] || ! $data['pro'] ? HOUR_IN_SECONDS : 12 * HOUR_IN_SECONDS );
		}
		return is_array( $data ) ? $data : self::parse( false );
	}

	// the first paid plan with its prices, its free trial and the money-back days
	private static function parse( $result ) {
		$data = array(
			'error'      => ! is_object( $result ),
			'pro'        => null,
			'money_back' => 0,
		);
		if ( ! is_object( $result ) ) {
			return $data;
		}
		$data['money_back'] = isset( $result->plugin->money_back_period ) ? absint( $result->plugin->money_back_period ) : 0;

		foreach ( $result->plans as $plan ) {
			$prices = array();
			foreach ( isset( $plan->pricing ) && is_array( $plan->pricing ) ? $plan->pricing : array() as $price ) {
				foreach ( array( 'lifetime', 'annual', 'monthly' ) as $cycle ) {
					if ( isset( $price->{ $cycle . '_price' } ) && is_numeric( $price->{ $cycle . '_price' } ) ) {
						$prices[] = array(
							'licenses' => empty( $price->licenses ) ? 'unlimited' : absint( $price->licenses ),
							'price'    => (float) $price->{ $cycle . '_price' },
							'cycle'    => $cycle,
							'currency' => isset( $price->currency ) ? sanitize_key( $price->currency ) : 'usd',
						);
						break;
					}
				}
			}

			if ( $prices && null === $data['pro'] ) {
				// fewest sites first, unlimited last
				usort(
					$prices,
					function ( $a, $b ) {
						$a = 'unlimited' === $a['licenses'] ? PHP_INT_MAX : $a['licenses'];
						$b = 'unlimited' === $b['licenses'] ? PHP_INT_MAX : $b['licenses'];
						return $a <=> $b;
					}
				);
				$data['pro'] = array(
					'id'         => isset( $plan->id ) ? absint( $plan->id ) : 0,
					'title'      => isset( $plan->title ) ? sanitize_text_field( $plan->title ) : '',
					'text'       => isset( $plan->description ) ? sanitize_text_field( $plan->description ) : '',
					'prices'     => $prices,
					// the free trial set in Freemius: its days (0: none), and whether it asks for a card first
					'trial'      => isset( $plan->trial_period ) ? absint( $plan->trial_period ) : 0,
					'trial_card' => ! empty( $plan->is_require_subscription ),
				);
			}
		}
		return $data;
	}

	// what Free and Pro have, for the Pricing and Free vs Pro tabs: true for the free plugin's features, false for Pro's
	public static function features( $free ) {
		$features = $free ? array(
			array( __( 'PDF, Word, Excel, CSV and PowerPoint on the page', 'softicon-document-viewer' ), __( 'Files open in the visitor\'s browser. No Google or Microsoft viewer, nothing leaves your site.', 'softicon-document-viewer' ) ),
			array( __( 'Search inside PDF and Word files', 'softicon-document-viewer' ), __( 'Every match highlighted, with next and previous.', 'softicon-document-viewer' ) ),
			array( __( 'Contents, page thumbnails and links to a page', 'softicon-document-viewer' ), __( 'Open at a page, and a link that opens the document at the page you are on.', 'softicon-document-viewer' ) ),
			array( __( 'Clickable links and text selection in PDFs', 'softicon-document-viewer' ), '' ),
			array( __( 'Zoom, fullscreen, print and download buttons', 'softicon-document-viewer' ), __( 'Each button can be turned off.', 'softicon-document-viewer' ) ),
			array( __( 'Lightbox', 'softicon-document-viewer' ), __( 'A button that opens the document in a popup.', 'softicon-document-viewer' ) ),
			array( __( 'Part of a spreadsheet', 'softicon-document-viewer' ), __( 'The first sheet and the cells to show.', 'softicon-document-viewer' ) ),
			array( __( 'Your colours and height', 'softicon-document-viewer' ), '' ),
			array( __( 'Shortcode for the Classic Editor and page builders', 'softicon-document-viewer' ), __( 'Elementor, Divi and any place a shortcode works.', 'softicon-document-viewer' ) ),
			array( __( 'Document Library', 'softicon-document-viewer' ), __( 'Your documents as a grid or list, with search, a file type menu and sorting. No limit on the number of documents.', 'softicon-document-viewer' ) ),
			array( __( 'Statistics: opens and downloads', 'softicon-document-viewer' ), __( 'How often each document is opened and downloaded, counted on your own site without cookies.', 'softicon-document-viewer' ) ),
		) : array(
			array( __( 'Real protection', 'softicon-document-viewer' ), __( 'Blocks printing, text copying, right-click and the download itself, not only the buttons.', 'softicon-document-viewer' ) ),
			array( __( 'Hidden file address', 'softicon-document-viewer' ), __( 'The viewer reads the file through a private link that runs out in minutes; its address is not in the page.', 'softicon-document-viewer' ) ),
			array( __( 'Watermark', 'softicon-document-viewer' ), __( 'Your text over every page, with the logged-in visitor\'s name or email.', 'softicon-document-viewer' ) ),
			array( __( 'Lead gate', 'softicon-document-viewer' ), __( 'Ask for a name and email before a document opens or before its download.', 'softicon-document-viewer' ) ),
			array( __( 'Leads list and CSV', 'softicon-document-viewer' ), __( 'Who asked for which document, with search and a CSV export.', 'softicon-document-viewer' ) ),
			array( __( 'Statistics history', 'softicon-document-viewer' ), __( 'Opens per day as a chart, any date range, pages read, top documents and a CSV export.', 'softicon-document-viewer' ) ),
			array( __( 'Library categories', 'softicon-document-viewer' ), __( 'Sort documents into categories, list only some of them, and give visitors a category menu.', 'softicon-document-viewer' ) ),
			array( __( 'Who can see', 'softicon-document-viewer' ), __( 'Everyone, logged-in users or chosen roles; the others see your message and a Log in link, and never get the file.', 'softicon-document-viewer' ) ),
			array( __( 'Password', 'softicon-document-viewer' ), __( 'A password before the document shows, saved only as a hash, with wrong guesses slowed down.', 'softicon-document-viewer' ) ),
			array( __( 'Your own logo', 'softicon-document-viewer' ), __( 'Your logo in the viewer\'s toolbar, with a link, left or right, for the whole site or one document.', 'softicon-document-viewer' ) ),
			array( __( 'Weekly statistics email', 'softicon-document-viewer' ), __( 'Opens, downloads, pages, the top 5 documents and new leads of the last 7 days in your inbox.', 'softicon-document-viewer' ) ),
		);
		return array_map(
			function ( $feature ) {
				return array(
					'title' => $feature[0],
					'text'  => $feature[1],
				);
			},
			$features
		);
	}

	// the videos: the short tour, the newest file type, the shortcode, then one per setting; a click plays one in a popup on the dashboard
	public static function videos() {
		return array(
			'https://www.youtube.com/watch?v=d8Giuz5k7ig' => __( 'Document Viewer in 30 seconds', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=26lTtSrjSpQ' => __( 'Protect your PDFs and turn readers into leads (Pro)', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=Ujg3swx4SeY' => __( 'Find any page fast: contents, page links and print', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=ZIe8-LA_EBc' => __( 'Make the links in your PDFs work', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=uDn6O7eZrvw' => __( 'Show PowerPoint slides on your pages', 'softicon-document-viewer' ),
			self::SHORTCODE_VIDEO                         => __( 'Use it in Elementor and the Classic Editor', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=kznWWJ8LBRU' => __( 'Every setting, explained', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=mIB4ggRL6XE' => __( 'Show only part of an Excel sheet', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=HveN2ydERG0' => __( 'Open files in a lightbox', 'softicon-document-viewer' ),
			'https://www.youtube.com/watch?v=8ZLpnEgAgtE' => __( 'Search inside PDF and Word files', 'softicon-document-viewer' ),
		);
	}

	// the dashboard is one page; each tab is a #/route in it
	public static function url( $tab = '' ) {
		return admin_url( 'admin.php?page=' . self::PAGE ) . ( $tab ? '#/' . $tab : '' );
	}

	public function menu() {
		add_menu_page(
			__( 'SoftIcon Document Viewer', 'softicon-document-viewer' ),
			__( 'Document Viewer', 'softicon-document-viewer' ),
			'manage_options',
			self::PAGE,
			array( $this, 'render' ),
			'dashicons-media-document',
			58
		);
		// with All Documents under it (includes/class-shortcode.php) the menu needs its own first item
		add_submenu_page( self::PAGE, __( 'SoftIcon Document Viewer', 'softicon-document-viewer' ), __( 'Dashboard', 'softicon-document-viewer' ), 'manage_options', self::PAGE, array( $this, 'render' ) );
	}

	// a post type shown under another menu gets no Add New item of its own
	public function add_new_menu() {
		$type = get_post_type_object( Shortcode::TYPE );
		if ( $type ) {
			add_submenu_page( self::PAGE, $type->labels->add_new_item, $type->labels->add_new_item, $type->cap->create_posts, 'post-new.php?post_type=' . Shortcode::TYPE );
		}
	}

	public function action_links( $links ) {
		array_unshift( $links, '<a href="' . esc_url( self::url() ) . '">' . esc_html__( 'Dashboard', 'softicon-document-viewer' ) . '</a>' );
		if ( ! self::is_pro() ) {
			$links[] = '<a href="' . esc_url( self::url( 'compare' ) ) . '" style="color:#b45309;font-weight:600">' . esc_html__( 'Free vs Pro', 'softicon-document-viewer' ) . '</a>';
		}
		return $links;
	}

	public function row_meta( $links, $file ) {
		if ( plugin_basename( ALDV_PLUGIN_PATH . 'softicon-document-viewer.php' ) === $file ) {
			$links[] = '<a href="' . esc_url( self::url( 'help' ) ) . '">' . esc_html__( 'Help', 'softicon-document-viewer' ) . '</a>';
		}
		return $links;
	}

	// a new file gets a new URL, so a browser never keeps an old copy after an update
	public static function version( $file ) {
		$time = file_exists( ALDV_PLUGIN_PATH . $file ) ? filemtime( ALDV_PLUGIN_PATH . $file ) : false;
		return $time ? ALDV_PLUGIN_VERSION . '.' . $time : ALDV_PLUGIN_VERSION;
	}

	public function enqueue_assets( $hook ) {
		if ( 'toplevel_page_' . self::PAGE !== $hook ) {
			return;
		}
		wp_enqueue_style( 'aldv-dashboard', ALDV_PLUGIN_URL . 'assets/css/dashboard.css', array(), self::version( 'assets/css/dashboard.css' ) );
		$script = file_exists( ALDV_PLUGIN_PATH . 'build/dashboard.asset.php' ) ? require ALDV_PLUGIN_PATH . 'build/dashboard.asset.php' : array(
			'dependencies' => array(),
			'version'      => ALDV_PLUGIN_VERSION,
		);
		wp_enqueue_script( 'aldv-dashboard', ALDV_PLUGIN_URL . 'build/dashboard.js', $script['dependencies'], $script['version'], true );
		wp_set_script_translations( 'aldv-dashboard', 'softicon-document-viewer', ALDV_PLUGIN_PATH . 'languages' );
		wp_add_inline_script( 'aldv-dashboard', 'window.aldvDashboard = ' . wp_json_encode( self::config() ) . ';', 'before' );
		// add-ons enqueue their tabs here; a script that adds tabs makes itself a dependency of aldv-dashboard
		do_action( 'aldv_dashboard_assets' );
	}

	// the tab names; their content is React (src/dashboard), an add-on adds its own through the aldv.dashboard.tabs JS filter
	public static function tabs() {
		$tabs = array(
			'welcome'   => __( 'Welcome', 'softicon-document-viewer' ),
			'documents' => __( 'Documents', 'softicon-document-viewer' ),
			'stats'     => __( 'Statistics', 'softicon-document-viewer' ),
		);
		// Pro with an active license has no use for them
		if ( ! self::is_pro() || self::locked() ) {
			$tabs['pricing'] = __( 'Pricing', 'softicon-document-viewer' );
			$tabs['compare'] = __( 'Free vs Pro', 'softicon-document-viewer' );
		}
		$tabs['help'] = __( 'Help', 'softicon-document-viewer' );
		return apply_filters( 'aldv_dashboard_tabs', $tabs );
	}

	private static function config() {
		$tabs = array();
		foreach ( self::tabs() as $key => $label ) {
			$tabs[] = array(
				'key'   => $key,
				'label' => $label,
			);
		}
		$videos = array();
		foreach ( self::videos() as $url => $title ) {
			$videos[] = array(
				'url'   => $url,
				'title' => $title,
			);
		}
		$config = array(
			'tabs'           => $tabs,
			'pro'            => self::is_pro(),
			// Pro without a license (the Pro plugin's aldv_pro_locked filter)
			'locked'         => self::locked(),
			'version'        => ALDV_PLUGIN_VERSION,
			'icon'           => ALDV_PLUGIN_URL . 'assets/images/icon-128x128.png',
			'videos'         => $videos,
			'shortcodeVideo' => self::SHORTCODE_VIDEO,
			'review'         => self::review(),
			// the message after the optional Freemius opt-in (vendor/fs-lite, which shows the opt-in on its own screen),
			// drawn by src/dashboard/OptIn.js; Pro has the full Freemius SDK instead, which shows its own screens
			'fsNotice'       => function_exists( 'softicon_document_viewer_fs' ) && method_exists( softicon_document_viewer_fs(), 'notice' ) ? softicon_document_viewer_fs()->notice() : null,
			'urls'           => array(
				'newPage'     => admin_url( 'post-new.php?post_type=page' ),
				'newDocument' => admin_url( 'post-new.php?post_type=' . Shortcode::TYPE ),
				'allDocs'     => admin_url( 'edit.php?post_type=' . Shortcode::TYPE ),
				'media'       => admin_url( 'upload.php' ),
			),
			'start'          => self::start(),
			// the Help tab's "Your site details", copied into a support topic (only copied, never sent)
			'site'           => array(
				'wp'    => get_bloginfo( 'version' ),
				'php'   => PHP_VERSION,
				'theme' => wp_get_theme()->get( 'Name' ),
			),
		);
		return apply_filters( 'aldv_dashboard_config', $config );
	}

	// plain text for React, which escapes it: get_the_title() turns & into &#038;
	private static function plain( $html ) {
		return trim( html_entity_decode( wp_strip_all_tags( (string) $html ), ENT_QUOTES, 'UTF-8' ) );
	}

	// Getting started (src/dashboard/GettingStarted.js): the editors on this site, and the newest documents with their shortcodes
	private static function start() {
		$docs = array();
		foreach ( get_posts(
			array(
				'post_type'        => Shortcode::TYPE,
				'post_status'      => 'publish',
				'numberposts'      => 5,
				'orderby'          => 'modified',
				'suppress_filters' => false,
			)
		) as $doc ) {
			$title  = self::plain( get_the_title( $doc ) );
			$docs[] = array(
				'id'    => (int) $doc->ID,
				'title' => '' !== $title ? $title : __( '(no title)', 'softicon-document-viewer' ),
				'edit'  => (string) get_edit_post_link( $doc->ID, 'raw' ),
			);
		}
		$count = wp_count_posts( Shortcode::TYPE );
		return array(
			'docs'       => $docs,
			'total'      => isset( $count->publish ) ? (int) $count->publish : 0,
			'elementor'  => did_action( 'elementor/loaded' ) > 0,
			'classic'    => class_exists( 'Classic_Editor' ),
			'blockTheme' => function_exists( 'wp_is_block_theme' ) && wp_is_block_theme(),
			'siteEditor' => admin_url( 'site-editor.php' ),
		);
	}

	// registered on every request (REST calls are not admin pages), see softicon-document-viewer.php
	public static function routes() {
		$admin = function () {
			return current_user_can( 'manage_options' );
		};
		register_rest_route(
			self::NS,
			'/dashboard/documents',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'documents' ),
				'permission_callback' => $admin,
			)
		);
		register_rest_route(
			self::NS,
			'/dashboard/plans',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'plans' ),
				'permission_callback' => $admin,
			)
		);
		register_rest_route(
			self::NS,
			'/dashboard/review',
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'review_answer' ),
				'permission_callback' => $admin,
				'args'                => array(
					'answer' => array(
						'type'     => 'string',
						'required' => true,
						'enum'     => array( 'later', 'done' ),
					),
				),
			)
		);
	}

	// the Document Viewer blocks in a list of parsed blocks, also inside groups and columns
	private static function viewers( $blocks ) {
		$found = array();
		foreach ( $blocks as $block ) {
			if ( Block::NAME === $block['blockName'] ) {
				$found[] = $block['attrs'];
			}
			if ( ! empty( $block['innerBlocks'] ) ) {
				$found = array_merge( $found, self::viewers( $block['innerBlocks'] ) );
			}
		}
		return $found;
	}

	// The Documents tab: every post, page, document or pattern with the block, newest first, with the files it shows
	public static function documents() {
		global $wpdb;
		$types = array_values( get_post_types( array( 'show_ui' => true ) ) );
		$ids   = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_content LIKE %s AND post_type IN (" . implode( ',', array_fill( 0, count( $types ), '%s' ) ) . ") AND post_status NOT IN ('trash','auto-draft','inherit') ORDER BY post_modified DESC LIMIT %d", array_merge( array( '%' . $wpdb->esc_like( '<!-- wp:' . Block::NAME ) . '%' ), $types, array( self::LIMIT + 1 ) ) ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare -- read on the dashboard only; the IN list is placeholders
		$ids   = array_map( 'intval', (array) $ids );
		$more  = count( $ids ) > self::LIMIT;
		$ids   = array_slice( $ids, 0, self::LIMIT );
		_prime_post_caches( $ids, false, false );

		$rows = array();
		foreach ( $ids as $id ) {
			$post = get_post( $id );
			if ( ! $post ) {
				continue;
			}
			$files = array();
			foreach ( self::viewers( parse_blocks( $post->post_content ) ) as $attrs ) {
				$url     = isset( $attrs['fileUrl'] ) ? (string) $attrs['fileUrl'] : '';
				$name    = isset( $attrs['fileName'] ) ? self::plain( $attrs['fileName'] ) : '';
				$files[] = array(
					'name'     => '' !== $name ? $name : rawurldecode( wp_basename( (string) wp_parse_url( $url, PHP_URL_PATH ) ) ),
					'ext'      => Block::extension( $url ),
					'lightbox' => ! empty( $attrs['lightbox'] ),
				);
			}
			$type   = get_post_type_object( $post->post_type );
			$status = get_post_status_object( $post->post_status );
			$title  = self::plain( get_the_title( $post ) );
			$rows[] = array(
				'id'        => $id,
				'title'     => '' !== $title ? $title : __( '(no title)', 'softicon-document-viewer' ),
				'type'      => $type ? $type->labels->singular_name : $post->post_type,
				'status'    => 'publish' !== $post->post_status && $status ? $status->label : '',
				'edit'      => (string) get_edit_post_link( $id, 'raw' ),
				'view'      => is_post_publicly_viewable( $post ) ? (string) get_permalink( $post ) : '',
				'files'     => $files,
				// a document made under All Documents has a shortcode, a block in a page or post does not
				'shortcode' => Shortcode::TYPE === $post->post_type ? Shortcode::code( $id ) : '',
			);
		}

		return rest_ensure_response(
			array(
				'rows'  => $rows,
				'more'  => $more,
				'limit' => self::LIMIT,
			)
		);
	}

	// when a published document was first seen, when it was last looked for, "later" until when, and "done"
	private static function review_state() {
		return wp_parse_args(
			get_option( self::REVIEW, array() ),
			array(
				'since'   => 0,
				'checked' => 0,
				'later'   => 0,
				'done'    => false,
			)
		);
	}

	// a short review request on this dashboard only: 3 days after a published page with the block is first seen,
	// until the person reviews, says they did, or asks again later (30 days)
	public static function review() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return null;
		}
		$review = self::review_state();
		if ( $review['done'] || $review['later'] > time() ) {
			return null;
		}
		// a published page, post or document with the block, looked for at most once a day until one is found
		if ( ! $review['since'] && $review['checked'] < time() - DAY_IN_SECONDS ) {
			$found             = new \WP_Query(
				array(
					'post_type'      => array_merge( array_values( get_post_types( array( 'exclude_from_search' => false ) ) ), array( Shortcode::TYPE ) ),
					'post_status'    => 'publish',
					's'              => 'wp:' . Block::NAME,
					'sentence'       => true,
					'posts_per_page' => 1,
					'fields'         => 'ids',
					'no_found_rows'  => true,
				)
			);
			$review['checked'] = time();
			$review['since']   = $found->posts ? time() : 0;
			update_option( self::REVIEW, $review, false );
		}
		if ( ! $review['since'] || $review['since'] > time() - 3 * DAY_IN_SECONDS ) {
			return null;
		}
		return array( 'url' => 'https://wordpress.org/support/plugin/softicon-document-viewer/reviews/#new-post' );
	}

	public static function review_answer( \WP_REST_Request $request ) {
		$review = self::review_state();
		if ( 'done' === $request->get_param( 'answer' ) ) {
			$review['done'] = true;
		} else {
			$review['later'] = time() + 30 * DAY_IN_SECONDS;
		}
		update_option( self::REVIEW, $review, false );
		return rest_ensure_response( array( 'ok' => true ) );
	}

	// the Pricing and Free vs Pro tabs: the plans from Freemius, what Free and Pro have, and what the checkout needs;
	// ?cached=1 only reads what is kept and never asks Freemius
	public static function plans( $request = null ) {
		$data             = self::freemius( ! ( $request && $request->get_param( 'cached' ) ) );
		$data['free']     = self::features( true );
		$data['pro_only'] = self::features( false );
		$product          = ( self::is_pro() && ! self::locked() ) ? null : self::product();
		$data['checkout'] = ! $product ? null : array(
			'product' => $product[0],
			'key'     => $product[1],
			// no image: the checkout shows the product icon set in Freemius (a remote image address is not
			// allowed in a WordPress.org plugin, and the site's own address is not sent)
			'base'    => 'https://checkout.freemius.com/plugin/' . $product[0] . '/',
		);
		return rest_ensure_response( $data );
	}

	// React draws the whole page into #aldv-dashboard
	public function render() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		?>
		<div class="wrap aldv-dash-notices">
			<h1 class="screen-reader-text"><?php echo esc_html( self::is_pro() ? __( 'SoftIcon Document Viewer Pro', 'softicon-document-viewer' ) : __( 'SoftIcon Document Viewer', 'softicon-document-viewer' ) ); ?></h1>
			<hr class="wp-header-end">
		</div>
		<div id="aldv-dashboard" class="aldv-dash">
			<noscript><p><?php esc_html_e( 'The Document Viewer dashboard needs JavaScript.', 'softicon-document-viewer' ); ?></p></noscript>
		</div>
		<?php
	}
}
