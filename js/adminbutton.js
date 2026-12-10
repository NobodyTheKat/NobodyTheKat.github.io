// Piccolo bottone in alto a destra, pensato solo per Gilberto: copia negli
// Appunti (clipboard) un comando pronto per aggiornare in locale il repo.
// Limite di sicurezza: non tocca MAI il repo da solo -- il comando e' di sola
// lettura (git pull) e va incollato ed eseguito a mano nel Terminale, dal
// proprio account git gia' autenticato sul Mac.
export function createAdminButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = 'Copia comando repo';
  button.textContent = '\u2699';
  Object.assign(button.style, {
    position: 'fixed', top: '1rem', right: '1rem', zIndex: '40',
    width: '2.2rem', height: '2.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--slot)', border: '2px solid var(--edge)', color: 'var(--muted)',
    fontSize: '1.1rem', cursor: 'pointer', opacity: '0.35', transition: 'opacity .2s'
  });
  button.addEventListener('mouseenter', () => { button.style.opacity = '1'; });
  button.addEventListener('mouseleave', () => { button.style.opacity = '0.35'; });

  button.addEventListener('click', async () => {
    const ok = confirm(
      'Copiare negli Appunti il comando per aggiornare in locale il repo del sito?\n' +
      'Va incollato ed eseguito tu stesso nel Terminale: il sito non modifica mai nulla da solo.'
    );
    if (!ok) return;
    const command = 'cd ~/Desktop/nobodythekat-repo && git pull';
    try {
      await navigator.clipboard.writeText(command);
      button.textContent = '\u2705';
    } catch {
      window.prompt('Copia manualmente questo comando:', command);
    }
    setTimeout(() => { button.textContent = '\u2699'; }, 1500);
  });

  return button;
}
