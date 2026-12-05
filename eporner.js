/*
 * ePorner catalog for Lampa (catalog only; no in-Lampa video playback).
 * Search API: https://www.eporner.com/api/v2/video/search/
 */
(function () {
    'use strict';

    if (window.ePornerLampaPluginLoaded === 'v3') return;
    window.ePornerLampaPluginLoaded = 'v3';

    var COMPONENT = 'eporner_catalog';
    var API = 'https://www.eporner.com/api/v2/video/search/';
    var PAGE_SIZE = 24;
    var componentRegistered = false;

    function log(message, error) {
        if (window.console && console.log) console.log('[ePorner] ' + message, error || '');
    }

    function Catalog(object) {
        var self = this;
        var scroll = new Lampa.Scroll({ mask: true, over: true });
        var request = new Lampa.Reguest();
        var alive = true;
        var page = object.page || 1;

        this.create = function () {
            self.activity.loader(true);
            var url = API + '?query=all&per_page=' + PAGE_SIZE + '&page=' + page +
                '&thumbsize=medium&order=latest&gay=0&lq=1&format=json';

            // This Lampa build's visible Request.get() calls an undefined `clear()`.
            // silent() uses the same JSON request path without that faulty clear call.
            request.silent(url, function (data) {
            request.silent(url, function (data) {
                if (!alive) return;
                self.activity.loader(false);

                var videos = data && (data.videos || data.data);
                if (!Array.isArray(videos) || !videos.length) {
                    self.activity.empty();
                    return;
                }

                videos.forEach(function (video) {
                    if (!video || !video.title) return;

                    var title = $('<div class="selector eporner-item" style="padding:1em;border-bottom:1px solid rgba(255,255,255,.12)"></div>');
                    var image = video.image || video.default_thumb || '';
                    var link = video.link || video.url || video.video || '';
                    var details = [video.duration, video.views ? (video.views + ' просмотров') : '']
                        .filter(Boolean).join(' · ');

                    title.append($('<div style="font-size:1.05em"></div>').text(video.title));
                    if (details) title.append($('<div style="opacity:.65;font-size:.8em;margin-top:.35em"></div>').text(details));
                    if (image) title.css({
                        'background-image': 'linear-gradient(90deg, rgba(0,0,0,.8), rgba(0,0,0,.25)), url("' +
                            String(image).replace(/["\\]/g, '') + '")',
                        'background-size': 'cover',
                        'background-position': 'center',
                        'min-height': '4em'
                    });

                    title.on('hover:enter', function () {
                        if (/^https:\/\//i.test(link) && window.open) window.open(link, '_blank');
                        else Lampa.Noty.show('Ссылка на страницу недоступна');
                    });
                    scroll.append(title);
                });
            }, function () {
                if (!alive) return;
                self.activity.loader(false);
                self.activity.empty();
                Lampa.Noty.show('Не удалось загрузить список ePorner');
            });

            return this.render();
        };

        this.render = function () { return scroll.render(); };
        this.destroy = function () {
            alive = false;
            request.clear();
            scroll.destroy();
        };
    }

    function registerComponent() {
        if (componentRegistered) return true;
        if (!window.Lampa || !Lampa.Component || typeof Lampa.Component.add !== 'function') return false;

        try {
            // Avoid Component.get(): it is absent in some Lampa builds.
            Lampa.Component.add(COMPONENT, Catalog);
            componentRegistered = true;
            return true;
        }
        catch (error) {
            log('Не удалось зарегистрировать экран каталога', error);
            return false;
        }
    }

    function addMenuButton() {
        if (!window.Lampa || !Lampa.Activity || !window.$) return false;
        var menu = $('.menu .menu__list').eq(0);
        if (!menu.length) return false;
        if (menu.find('.eporner-menu-item').length) return true;

        var item = $('<li class="menu__item selector eporner-menu-item">' +
            '<div class="menu__ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">' +
            '<path d="M4 4h16v12H4zM2 18h20v2H2z"/></svg></div>' +
            '<div class="menu__text">ePorner</div></li>');

        item.on('hover:enter', function () {
            if (!registerComponent()) {
                Lampa.Noty.show('Не удалось открыть каталог ePorner');
                return;
            }
            try {
                Lampa.Activity.push({
                    url: '',
                    title: 'ePorner',
                    component: COMPONENT,
                    page: 1
                });
            }
            catch (error) {
                log('Ошибка открытия каталога', error);
                Lampa.Noty.show('Ошибка открытия каталога ePorner');
            }
        });
        menu.append(item);
        log('Кнопка добавлена в левое меню');
        return true;
    }

    function start() {
        log('Скрипт загружен; ожидаю меню Lampa');
        var attempts = 0;
        var timer = window.setInterval(function () {
            attempts++;
            try {
                if (window.Lampa && Lampa.Component && Lampa.Activity && window.$) {
                    // Keep startup minimal: register the catalog only after the user opens it.
                    if (addMenuButton()) {
                        window.clearInterval(timer);
                        return;
                    }
                }
            }
            catch (error) {
                log('Ошибка при добавлении кнопки', error);
            }

            if (attempts >= 120) {
                window.clearInterval(timer);
                log('Не нашёл список меню Lampa за 60 секунд');
            }
        }, 500);
    }

    try { start(); }
    catch (error) { log('Не удалось запустить плагин', error); }
})();
