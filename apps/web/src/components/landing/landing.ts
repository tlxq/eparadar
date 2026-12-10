function fadeInOnce() {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('on');
        io.unobserve(entry.target);
      }),
    { rootMargin: '0px 0px -15% 0px' },
  );
  document.querySelectorAll('.fade').forEach((el) => io.observe(el));
}

export function startLanding() {
  document.documentElement.classList.add('js-ready');
  fadeInOnce();
}
