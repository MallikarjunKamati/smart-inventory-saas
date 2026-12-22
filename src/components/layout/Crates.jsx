import './crates.css'
const CRATES = [[-95, 60, 0], [15, 60, 0], [-40, -45, 0], [125, 60, -40]]
const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom']
export default function Crates() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="stack">
        {CRATES.map(([x, y, z], i) => (
          <div key={i} className="crate" style={{ transform: `translate3d(${x}px, ${y}px, ${z}px)` }}>
            {FACES.map((f) => <span key={f} className={`face ${f}`} />)}
          </div>))}
      </div>
    </div>)
}
