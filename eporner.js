/*
 * ePorner catalog for Lampa (catalog only; no in-Lampa video playback).
 * ePorner catalog for Lampa with poster cards and an experimental direct-stream resolver.
 * Search API: https://www.eporner.com/api/v2/video/search/
 */
(function () {
    'use strict';

    if (window.ePornerLampaPluginLoaded === 'v3') return;
    window.ePornerLampaPluginLoaded = 'v3';
    // Do not return early on a repeat load: Lampa can rebuild its menu while
    // keeping the same WebView. addMenuButton() below prevents duplicates.
    window.ePornerLampaPluginLoaded = 'v10';

    var COMPONENT = 'eporner_catalog';
    var API = 'https://www.eporner.com/api/v2/video/search/';
    var PAGE_SIZE = 24;
    var componentRegistered = false;

    function log(message, error) {
        if (window.console && console.log) console.log('[ePorner] ' + message, error || '');
    }

    function imageUrl(video) {
        var image = video.image || video.default_thumb || '';
        if (image && typeof image === 'object') image = image.src || image.url || image.thumb || '';
        if (!image && video.thumbs && video.thumbs.length) {
            var thumb = video.thumbs[0];
            image = typeof thumb === 'string' ? thumb : (thumb.src || thumb.url || '');
        }
        if (typeof image !== 'string') return '';
        if (image.indexOf('//') === 0) image = 'https:' + image;
        return image;
    }

    function videoPageUrl(video) {
        var url = video.link || video.url || video.video || '';
        if (url && url.indexOf('//') === 0) url = 'https:' + url;
        if (url && url.charAt(0) === '/') url = 'https://www.eporner.com' + url;
        return url;
    }

    function videoId(video, pageUrl) {
        if (video.id) return String(video.id);
        var match = String(pageUrl || '').match(/(?:video-|hd-porn\/|embed\/)([a-z0-9]+)/i);
        return match ? match[1] : '';
    }

    function playerHash(hash) {
        var result = '';
        for (var i = 0; i < 32; i += 8) {
            result += parseInt(hash.substr(i, 8), 16).toString(36);
        }
        return result;
    }

    function selectStream(data) {
        var groups = data && data.sources;
        var candidates = [];
        if (!groups) return null;

        Object.keys(groups).forEach(function (kind) {
            var variants = groups[kind] || {};
            Object.keys(variants).forEach(function (format) {
                var variant = variants[format];
                var src = variant && (variant.src || variant.url);
                if (!src || !/^https?:\/\//i.test(src)) return;
                var quality = String(format).match(/(\d{3,4})p/i);
                var height = quality ? parseInt(quality[1], 10) : 0;
                var isHls = kind.toLowerCase() === 'hls' || /\.m3u8(?:$|\?)/i.test(src);
                var isAv1 = /av1/i.test(format);
                candidates.push({ url: src, score: height + (isHls ? 0 : 10000) + (isAv1 ? -5000 : 0) });
            });
        });

        candidates.sort(function (a, b) { return b.score - a.score; });
        return candidates[0] || null;
    }

    function Catalog(object) {
        var self = this;
        var scroll = new Lampa.Scroll({ mask: true, over: true });
        var request = new Lampa.Reguest();
        var alive = true;
        var page = object.page || 1;

        function stopLoading() {
            if (alive) self.activity.loader(false);
        }

        function playVideo(video) {
            var pageUrl = videoPageUrl(video);
            var id = videoId(video, pageUrl);
            if (!pageUrl || !id) {
                Lampa.Noty.show('Не удалось определить страницу видео ePorner');
                return;
            }

            if (typeof request.native !== 'function') {
                Lampa.Noty.show('В этой версии Lampa нет запроса для чтения страницы ePorner');
                return;
            }

            self.activity.loader(true);
            request.native(pageUrl, function (html) {
                if (!alive) return;
                var match = String(html || '').match(/hash\s*[:=]\s*["']([0-9a-f]{32})["']/i);
                if (!match) {
                    stopLoading();
                    Lampa.Noty.show('ePorner не отдал ключ потока. Нужен серверный парсер для этой сети.');
                    return;
                }

                var resolveUrl = 'https://www.eporner.com/xhr/video/' + encodeURIComponent(id) +
                    '?hash=' + playerHash(match[1]) +
                    '&device=generic&domain=www.eporner.com&fallback=false';

                request.silent(resolveUrl, function (data) {
                    if (!alive) return;
                    stopLoading();
                    var stream = selectStream(data);
                    if (!stream) {
                        Lampa.Noty.show((data && data.message) || 'ePorner не вернул прямой поток для этого видео');
                        return;
                    }

                    Lampa.Player.play({
                        url: stream.url,
                        title: video.title || 'ePorner',
                        thumbnail: imageUrl(video)
                    });
                }, function () {
                    if (!alive) return;
                    stopLoading();
                    Lampa.Noty.show('Lampa не смогла получить поток ePorner; возможно, запрос блокирует защита сайта или CORS');
                });
            }, function () {
                if (!alive) return;
                stopLoading();
                Lampa.Noty.show('Lampa не смогла прочитать страницу ePorner. Для воспроизведения может понадобиться серверный парсер.');
            }, null, { dataType: 'text' });
        }

        this.create = function () {
            self.activity.loader(true);
            var url = API + '?query=all&per_page=' + PAGE_SIZE + '&page=' + page +
                '&thumbsize=medium&order=latest&gay=0&lq=1&format=json';
                '&thumbsize=medium&thumbs=default&order=latest&gay=0&lq=1&format=json';

            // This Lampa build's visible Request.get() calls an undefined `clear()`.
            // silent() uses the same JSON request path without that faulty clear call.
            request.get(url, function (data) {
            request.silent(url, function (data) {
                if (!alive) return;
                self.activity.loader(false);

                var videos = data && (data.videos || data.data);
                if (!Array.isArray(videos) || !videos.length) {
                    self.activity.empty();
                    return;
                }

                var grid = $('<div class="eporner-grid" style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:.8em;padding:.6em"></div>');
                scroll.append(grid);

                videos.forEach(function (video) {
                    if (!video || !video.title) return;

                    var title = $('<div class="selector eporner-item" style="padding:1em;border-bottom:1px solid rgba(255,255,255,.12)"></div>');
                    var image = video.image || video.default_thumb || '';
                    var link = video.link || video.url || video.video || '';
                    var details = [video.duration, video.views ? (video.views + ' просмотров') : '']
                    var image = imageUrl(video);
                    var details = [video.length_min || video.duration, video.views ? (video.views + ' просмотров') : '']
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
                    var card = $('<div class="selector eporner-card" style="width:15em;flex:0 0 15em;overflow:hidden;border-radius:.45em;background:rgba(255,255,255,.08)"></div>');
                    var poster = $('<div style="height:9em;background:#111;overflow:hidden;position:relative"></div>');
                    if (image) {
                        $('<img>').attr('src', image).attr('alt', '').css({
                            width: '100%', height: '100%', 'object-fit': 'cover', display: 'block'
                        }).appendTo(poster);
                    }
                    var duration = video.length_min || video.duration;
                    if (duration) {
                        poster.append($('<div style="position:absolute;right:.35em;bottom:.35em;background:rgba(0,0,0,.75);padding:.15em .35em;border-radius:.2em;font-size:.8em"></div>').text(duration));
                    }
                    card.append(poster);
                    card.append($('<div style="padding:.55em .65em .7em;height:4.5em;overflow:hidden"></div>')
                        .append($('<div style="font-size:.92em;line-height:1.25em;max-height:2.5em;overflow:hidden"></div>').text(video.title))
                        .append(details ? $('<div style="opacity:.65;font-size:.75em;margin-top:.3em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>').text(details) : ''));

                    title.on('hover:enter', function () {
                        if (/^https:\/\//i.test(link) && window.open) window.open(link, '_blank');
                        else Lampa.Noty.show('Ссылка на страницу недоступна');
                    card.on('hover:enter', function () {
                        try {
                            playVideo(video);
                        }
                        catch (error) {
                            stopLoading();
                            log('Ошибка попытки воспроизведения', error);
                            Lampa.Noty.show('Не удалось получить прямой видеопоток ePorner');
                        }
                    });
                    scroll.append(title);
                    grid.append(card);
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
            if (typeof request.clear === 'function') request.clear();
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
