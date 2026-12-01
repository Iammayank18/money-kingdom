export default function Row({ op, l, sub, v, cls }) {
  return (
    <div className={'ir' + (cls ? ' ' + cls : '')}>
      <span className="op">{op}</span>
      <span className="l">{l}{sub && <small>{sub}</small>}</span>
      <span className="v num">{v}</span>
    </div>
  );
}
