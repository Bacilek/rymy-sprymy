import Modal from './Modal';

export default function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Jak se hraje" onClose={onClose}>
      <ol className="help">
        <li>
          Pusť beat. Míček skáče po čtyřech políčkách, <b>jedno políčko = jedna doba</b>.
        </li>
        <li>
          Na doby <b>1–3</b> skládáš verš, na dobu <b>4</b> řekneš slovo, které se rýmuje se zvýrazněným slovem (nebo
          rovnou to slovo).
        </li>
        <li>
          Barva a písmeno (A/B) ukazují, které takty se mají rýmovat mezi sebou. <b>AABB</b> = 1+2 a 3+4,{' '}
          <b>ABAB</b> = 1+3 a 2+4…
        </li>
        <li>
          V režimu <b>Párty</b> zadej jména hráčů v nastavení, hra ukazuje, kdo je na řadě, a takt předem upozorní na
          střídání.
        </li>
        <li>
          <b>Sdílet</b> vytvoří odkaz se stejnými slovy, beatem i schématem – kámoš dostane úplně stejnou hru.
        </li>
      </ol>
      <h3 className="eyebrow">Klávesy</h3>
      <ul className="help">
        <li>
          <kbd>Mezerník</kbd> start / stop
        </li>
        <li>
          <kbd>N</kbd> nová slova
        </li>
        <li>
          <kbd>F</kbd> celá obrazovka
        </li>
        <li>
          <kbd>S</kbd> nastavení
        </li>
      </ul>
    </Modal>
  );
}
