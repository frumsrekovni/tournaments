(function () {
	var SETTINGS = {
		endpoint:
			'https://script.google.com/macros/s/AKfycbznQmKHpKtUA-4UdpSK5stswzy5YZd8FR6YVZgSBkRw5yOP4bmlWKsRjgOW9Mv5x4uW/exec',
		seats: 20,
		closes: '2027-01-14T23:59:59+01:00',
		closedText: 'Registration closed on January 14th, 2027.',
	};

	var form = document.getElementById('reg-form');
	var notice = document.getElementById('reg-notice');
	var status = document.getElementById('reg-status');
	var rows = document.getElementById('reg-rows');
	var count = document.getElementById('reg-count');
	var listStatus = document.getElementById('reg-empty');
	var table = document.getElementById('reg-table');
	var waitBox = document.getElementById('waitlist');
	var waitRows = document.getElementById('wait-rows');
	var waitCount = document.getElementById('reg-wait-count');
	var fullNotice = document.getElementById('reg-full');
	var section = document.getElementById('register');
	var lastPlayers = null;

	var endpoint = (SETTINGS.endpoint || '').trim();
	var DEMO = !/^https?:\/\//.test(endpoint);
	var DEMO_KEY = 'mcr_registrations_preview';

	function showNotice(text) {
		notice.textContent = text;
		notice.hidden = false;
	}

	var now = Date.now();
	if (now > Date.parse(SETTINGS.closes)) {
		showNotice(SETTINGS.closedText);
	} else {
		form.hidden = false;
		if (DEMO) {
			showNotice(
				'Preview mode: registrations are only saved in this browser until the spreadsheet is connected.',
			);
			notice.classList.add('notice-preview');
		}
	}

	function demoRows() {
		try {
			return JSON.parse(localStorage.getItem(DEMO_KEY)) || [];
		} catch (e) {
			return [];
		}
	}

	function cell(text) {
		var td = document.createElement('td');
		td.textContent = text;
		return td;
	}

	function render(d) {
		var players = (d && d.players) || [];
		var seated = players.slice(0, SETTINGS.seats);
		var waiting = players.slice(SETTINGS.seats);
		lastPlayers = players;
		count.textContent = seated.length;
		waitCount.textContent = waiting.length ? ', ' + waiting.length + ' on the waitlist' : '';
		rows.replaceChildren.apply(
			rows,
			seated.map(function (p, i) {
				var paid = p.paid === true;
				var state = document.createElement('span');
				state.className = 'state ' + (paid ? 'state-paid' : 'state-unpaid');
				state.textContent = paid ? 'Confirmed' : 'Awaiting payment';
				var status = document.createElement('td');
				status.appendChild(state);
				var tr = document.createElement('tr');
				tr.append(cell(i + 1), cell(String(p.name)), status);
				return tr;
			}),
		);
		waitRows.replaceChildren.apply(
			waitRows,
			waiting.map(function (p, i) {
				var tr = document.createElement('tr');
				tr.append(cell(i + 1), cell(String(p.name)));
				return tr;
			}),
		);
		waitBox.hidden = !waiting.length;
		var full = players.length >= SETTINGS.seats;
		fullNotice.hidden = !full || form.hidden;
		form.querySelector('[type=submit]').textContent = full ? 'Join the waitlist' : 'Register';
		table.hidden = !players.length;
		listStatus.textContent = players.length ? '' : 'No one has registered yet.';
		listStatus.hidden = !!players.length;
	}

	function placeOf(name, players) {
		for (var i = players.length - 1; i >= 0; i--) {
			if (String(players[i].name).trim() === name) return i;
		}
		return -1;
	}

	function wait(ms) {
		return new Promise(function (resolve) {
			setTimeout(resolve, ms);
		});
	}

	function jsonp(url) {
		return new Promise(function (resolve, reject) {
			var cb = '__mcr_' + Math.random().toString(36).slice(2);
			var s = document.createElement('script');
			var timer = setTimeout(function () {
				done(false, new Error('timeout'));
			}, 9000);
			function done(ok, data) {
				clearTimeout(timer);
				try {
					delete window[cb];
				} catch (e) {}
				s.remove();
				ok ? resolve(data) : reject(data);
			}
			window[cb] = function (data) {
				done(true, data);
			};
			s.onerror = function () {
				done(false, new Error('network'));
			};
			s.src = url + (url.indexOf('?') > -1 ? '&' : '?') + 'callback=' + cb;
			document.body.appendChild(s);
		});
	}

	function load() {
		if (DEMO) {
			var d = { players: demoRows() };
			render(d);
			return Promise.resolve(d);
		}
		return jsonp(endpoint + '?list=1')
			.then(function (d) {
				render(d);
				return d;
			})
			.catch(function () {
				if (!rows.children.length) {
					listStatus.hidden = false;
					listStatus.textContent = 'The list of registered players could not be loaded. Registering still works.';
				}
				return null;
			});
	}

	function setStatus(text, isError) {
		status.textContent = text;
		status.classList.toggle('form-status-error', !!isError);
	}

	form.addEventListener('submit', function (e) {
		e.preventDefault();
		var data = new FormData(form);
		var name = String(data.get('name') || '').trim().slice(0, 60);
		var email = String(data.get('email') || '').trim();
		var notes = String(data.get('notes') || '').trim().slice(0, 400);
		if (!name || !email) {
			setStatus('Enter your name and email to register.', true);
			(name ? form.email : form.name).focus();
			return;
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			setStatus('Enter a valid email address, like name@example.com.', true);
			form.email.focus();
			return;
		}
		var button = form.querySelector('[type=submit]');
		button.disabled = true;
		setStatus('Registering…');
		var payload = { name: name, email: email, notes: notes };
		var before = lastPlayers ? lastPlayers.length : null;
		var request = DEMO
			? new Promise(function (resolve) {
					var list = demoRows();
					list.push({ name: name, paid: false });
					localStorage.setItem(DEMO_KEY, JSON.stringify(list));
					resolve();
				})
			: fetch(endpoint, { method: 'POST', mode: 'no-cors', body: JSON.stringify(payload) });
		request
			.then(function () {
				form.reset();
				return wait(DEMO ? 0 : 1200)
					.then(load)
					.then(function (d) {
						var index = d ? placeOf(name, d.players || []) : -1;
						if (index === -1 && before !== null) index = before;
						if (index >= SETTINGS.seats) {
							setStatus(
								'Thank you! You’re on the waitlist as number ' +
									(index - SETTINGS.seats + 1) +
									'. Please don’t pay yet. We’ll email you if a seat opens up.',
							);
						} else {
							setStatus('Thank you! You’re now registered! Remember to pay the registration fee to confirm your seat');
						}
					});
			})
			.catch(function () {
				setStatus('Registration failed. Check your connection and try again, or email tigermahjong@gmail.com.', true);
			})
			.finally(function () {
				button.disabled = false;
			});
	});

	if ('IntersectionObserver' in window && section) {
		var io = new IntersectionObserver(
			function (entries) {
				if (entries[0].isIntersecting) {
					io.disconnect();
					load();
				}
			},
			{ rootMargin: '400px' },
		);
		io.observe(section);
	} else {
		load();
	}
})();
