(function() {
    console.log('--- GLOBAL SYSTEM TERMINAL RUNTIME LOADED ---');

    function initNativeLogin() {
        var form = document.getElementById('login-form');
        var btn = document.getElementById('login-btn');
        var emailInput = document.getElementById('login-email');
        var passwordInput = document.getElementById('login-password');
        var toggleBtn = document.getElementById('toggle-password-btn');
        var errorBox = document.getElementById('login-error');

        if (!btn || btn.__native_bound) return;
        btn.__native_bound = true;
        console.log('--- BINDING NATIVE LOGIN HANDLERS ---');

        btn.style.cursor = 'pointer';

        if (toggleBtn && !toggleBtn.__native_bound) {
            toggleBtn.__native_bound = true;
            toggleBtn.style.cursor = 'pointer';
            toggleBtn.addEventListener('click', function(e) {
                if (e && e.preventDefault) e.preventDefault();
                if (e && e.stopPropagation) e.stopPropagation();
                if (passwordInput) {
                    passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
                }
            });
        }

        async function doLogin(e) {
            if (e && e.preventDefault) e.preventDefault();
            if (e && e.stopPropagation) e.stopPropagation();

            var email = (emailInput ? emailInput.value : '').trim();
            var password = passwordInput ? passwordInput.value : '';

            if (!email || !password) {
                if (errorBox) {
                    errorBox.innerText = 'PLEASE ENTER EMAIL AND PASSWORD';
                    errorBox.style.display = 'block';
                }
                return;
            }

            if (errorBox) errorBox.style.display = 'none';
            btn.disabled = true;
            btn.innerHTML = 'AUTHENTICATING...';

            try {
                var res = await fetch('/api/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({ email: email, password: password })
                });

                var data = await res.json();

                if (res.ok && data.access_token) {
                    localStorage.setItem('token', data.access_token);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    document.cookie = "is_logged_in=1; path=/; max-age=86400";
                    btn.innerHTML = 'SUCCESS! REDIRECTING...';
                    window.location.href = '/';
                } else {
                    var msg = data.message || 'ACCESS DENIED: INVALID CREDENTIALS.';
                    if (errorBox) {
                        errorBox.innerText = msg.toUpperCase();
                        errorBox.style.display = 'block';
                    }
                    btn.disabled = false;
                    btn.innerHTML = 'Establish Connection &rarr;';
                }
            } catch (err) {
                console.error('Login network error:', err);
                if (errorBox) {
                    errorBox.innerText = 'CONNECTION ERROR: UNABLE TO REACH AUTH NODE';
                    errorBox.style.display = 'block';
                }
                btn.disabled = false;
                btn.innerHTML = 'Establish Connection &rarr;';
            }
        }

        btn.addEventListener('click', doLogin);
        if (form) {
            form.addEventListener('submit', doLogin);
        }
        if (emailInput) {
            emailInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') doLogin(e);
            });
        }
        if (passwordInput) {
            passwordInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') doLogin(e);
            });
        }
    }

    function initNativeSidebar() {
        if (window.location.pathname === '/login') return;

        var user = null;
        try {
            var raw = localStorage.getItem('user');
            if (raw) user = JSON.parse(raw);
        } catch(e) {}

        if (user) {
            var avatarEl = document.querySelector('header span.drop-shadow-md');
            if (avatarEl && (avatarEl.innerText === 'U' || !avatarEl.innerText) && user.name) {
                avatarEl.innerText = user.name.charAt(0).toUpperCase();
            }
            var nameEl = document.querySelector('header .text-\\[13px\\]');
            if (nameEl && !nameEl.innerText && user.name) {
                nameEl.innerText = user.name;
            }
            var roleEl = document.querySelector('header .text-\\[9px\\].tracking-\\[0\\.2em\\]');
            if (roleEl && !roleEl.innerText && user.role) {
                roleEl.innerText = user.role.replace('_', ' ').toUpperCase();
            }
        }

        var nav = document.querySelector('aside nav');
        if (nav && nav.querySelectorAll('a').length === 0) {
            var navItems = [
                { name: 'Dashboard', path: '/' },
                { name: 'Personnel', path: '/personnel' },
                { name: 'Armory', path: '/armory' },
                { name: 'Communication', path: '/communication' },
                { name: 'Logistics', path: '/logistics' },
                { name: 'Mess & Rations', path: '/mess' },
                { name: 'Vehicles', path: '/vehicles' },
                { name: 'Generators', path: '/generators' },
                { name: 'Fuel Station', path: '/fuel' },
                { name: 'User Management', path: '/users' }
            ];

            var curPath = window.location.pathname;
            var html = '<div class="text-[10px] font-bold tracking-[0.2em] text-slate-600 uppercase mb-4 px-2">Navigation</div>';
            navItems.forEach(function(item) {
                var isActive = (curPath === item.path) || (item.path !== '/' && curPath.startsWith(item.path));
                var activeClass = isActive ? 'text-white bg-blue-600/20' : 'text-slate-400 hover:text-white hover:bg-white/[0.03]';
                html += '<a href="' + item.path + '" class="flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 text-sm font-medium relative group overflow-hidden ' + activeClass + '">';
                if (isActive) {
                    html += '<div class="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-transparent"></div>';
                    html += '<div class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-1/2 bg-blue-500 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,1)]"></div>';
                }
                html += '<span class="relative z-10 tracking-wide">' + item.name + '</span></a>';
            });
            nav.innerHTML = html;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            initNativeLogin();
            initNativeSidebar();
        });
    } else {
        initNativeLogin();
        initNativeSidebar();
    }
    setInterval(initNativeLogin, 300);
    setInterval(initNativeSidebar, 300);
})();
