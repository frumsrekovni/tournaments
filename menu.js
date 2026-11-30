(function () {
	var menu = document.querySelector('.menu');
	if (!menu) return;
	var button = menu.querySelector('.menu-button');
	var list = menu.querySelector('.menu-list');

	function setOpen(open) {
		list.hidden = !open;
		menu.classList.toggle('is-open', open);
		button.setAttribute('aria-expanded', open ? 'true' : 'false');
		button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
	}

	button.addEventListener('click', function () {
		setOpen(list.hidden);
		if (!list.hidden) list.querySelector('a').focus();
	});
	list.addEventListener('click', function (e) {
		if (e.target.closest('a')) setOpen(false);
	});
	document.addEventListener('click', function (e) {
		if (!menu.contains(e.target)) setOpen(false);
	});
	document.addEventListener('keydown', function (e) {
		if (e.key === 'Escape' && !list.hidden) {
			setOpen(false);
			button.focus();
		}
	});
})();
