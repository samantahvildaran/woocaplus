<?php

defined('ABSPATH') || exit;

class WoocaPlus_Loyalty_Admin_Menu
{
    public function __construct()
    {
        add_action('admin_menu', [$this, 'add_menu_page']);
        add_action('admin_enqueue_scripts', [$this, 'enqueue_assets']);
        add_action('admin_head', [$this, 'fix_menu_icon_size']);
        add_filter('admin_footer_text', [$this, 'replace_admin_footer_text']);
    }

    public function add_menu_page()
    {
        add_menu_page(
            'افزونه باشگاه مشتریان ووکاپلاس',
            'باشگاه مشتریان ووکاپلاس',
            'manage_options',
            'woocaplus-loyalty',
            [$this, 'render_settings_page'],
            WOOCAPLUS_LOYALTY_IMG_URL . 'icon-20x20.webp',
            30
        );
    }

    public function fix_menu_icon_size()
    {
        echo '<style>#toplevel_page_woocaplus-loyalty .wp-menu-image img{width:20px;height:20px;object-fit:contain;padding-top:7px;}</style>';
    }

    public function replace_admin_footer_text($footer_text)
    {
        $screen = function_exists('get_current_screen') ? get_current_screen() : null;

        if ($screen && 'toplevel_page_woocaplus-loyalty' === $screen->id) {
            return '';
        }

        return $footer_text;
    }

    public function render_settings_page()
    {
        include WOOCAPLUS_LOYALTY_PLUGIN_DIR . 'admin/views/settings-page.php';
    }

    public function enqueue_assets($hook)
    {
        if ('toplevel_page_woocaplus-loyalty' !== $hook) {
            return;
        }

        wp_enqueue_style(
            'woocaplus-loyalty-fontawesome',
            WOOCAPLUS_LOYALTY_PLUGIN_URL . 'admin/fontawesome/css/all.min.css',
            [],
            WOOCAPLUS_LOYALTY_VERSION
        );

        wp_enqueue_style(
            'woocaplus-loyalty-admin',
            WOOCAPLUS_LOYALTY_PLUGIN_URL . 'admin/assets/admin-style.css',
            ['woocaplus-loyalty-fontawesome'],
            WOOCAPLUS_LOYALTY_VERSION
        );

        wp_enqueue_script(
            'woocaplus-loyalty-admin',
            WOOCAPLUS_LOYALTY_PLUGIN_URL . 'admin/assets/admin-script.js',
            ['jquery'],
            WOOCAPLUS_LOYALTY_VERSION,
            true
        );

        wp_localize_script('woocaplus-loyalty-admin', 'woocaplus_loyalty', [
            'ajax_url'    => admin_url('admin-ajax.php'),
            'nonce_test'  => wp_create_nonce('woocaplus_loyalty_test_nonce'),
            'nonce_save'  => wp_create_nonce('woocaplus_loyalty_save_nonce'),
            'nonce_sync'  => wp_create_nonce('woocaplus_loyalty_sync_nonce'),
            'panel_url'   => WoocaPlus_Loyalty_Settings::get_panel_url(),
        ]);
    }
}