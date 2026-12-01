import { useApp } from '../AppContext.js';
import { CUR, dim, mName } from '../lib/dates.js';
import { inr } from '../lib/format.js';
import { nextMonthPlan } from '../lib/plan.js';
import Row from './Row.jsx';

const names = (list) => list.map((r) => r.n).join(', ');

/** Agle mahine ka hisaab, step by step. */
export default function NextMonthCard() {
  const { data } = useApp();
  const P = nextMonthPlan(data);
  const M = P.money;
  const nm = mName(P.nxt, { month: 'long' });
  const cm = mName(CUR, { month: 'short' });
  const goalOk = P.bachat >= P.goal;
  const tone = (M && M.end < 0) || P.bachat < 0 ? 'bad' : goalOk ? 'good' : 'warn';
  const daily = Math.max(0, (P.v.amt + Math.max(0, P.bachat - P.goal)) / dim(P.nxt));

  return (
    <div className="next">
      <div className="panel-head"><h3>{nm} ka hisaab</h3><p className="sub">Agla mahina, andaze se</p></div>
      <div className="info-rows">
        {M && (
          <>
            <Row l="Abhi cash + bank + UPI" v={inr(M.T.liquid)} />
            {M.T.cardDue > 0 && <Row op="−" l="Card ka baaki bill" sub="pura bharna maan ke" v={inr(M.T.cardDue)} />}
            {M.salary > 0 && <Row op="+" l={cm + ' ki salary abhi aani hai'} v={inr(M.salary)} />}
            {M.restSpend > 0 && <Row op="−" l={cm + ' ke baaki kharche'} sub="aane wale bills + roz ka andaza" v={inr(M.restSpend)} />}
            {M.pendSave > 0 && <Row op="−" l={cm + ' ki baaki SIP / saving'} v={inr(M.pendSave)} />}
            {M.udThis !== 0 && <Row op={M.udThis > 0 ? '+' : '−'} l={'Udhaar, ' + cm + ' mein due'} v={inr(Math.abs(M.udThis))} />}
            <Row op="=" l={nm + ' shuru mein'} v={inr(M.start)} cls="tot" />
          </>
        )}
        {!M && <Row op="+" l="Salary" v={inr(P.income)} />}
        <Row op="−" l="Fixed kharche" sub={P.fixedList.length ? names(P.fixedList) : 'koi nahi'} v={inr(P.fixed)} />
        <Row op="−" l="Roz ka kharcha (andaza)" sub={P.v.basis} v={inr(P.v.amt)} />
        {!M && <Row op="=" l="Bachat" v={inr(P.bachat)} cls="tot" />}
        {M && P.save > 0 && <Row op="−" l="Savings mein jaayega" sub={names(P.saveList) + ', yeh bhi bachat hai'} v={inr(P.save)} />}
        {M && P.ud.nextMonth !== 0 && <Row op={P.ud.nextMonth > 0 ? '+' : '−'} l={'Udhaar, ' + nm + ' mein due'} v={inr(Math.abs(P.ud.nextMonth))} />}
        {M && <Row op="=" l={nm + ' end mein kharch layak'} sub="salary ke bina" v={inr(M.endNoSalary)} cls="tot" />}
        {M && P.income > 0 && <Row op="+" l={nm + ' ki salary'} sub="aane par hi judegi, abhi nahi joda" v={inr(P.income)} />}
        {M && P.income > 0 && <Row op="=" l="Salary aane ke baad" v={inr(M.end)} cls="tot" />}
      </div>
      {!(P.income > 0) ? (
        <div className="verdict warn"><b>Salary set nahi</b><span>Setup mein monthly income daalo, tab agle mahine ka hisaab banega.</span></div>
      ) : (
        <div className={'verdict ' + tone}>
          <b className="num">
            {M && M.end < 0
              ? inr(-M.end) + ' kam pad sakte hain'
              : P.bachat < 0
                ? 'Kharcha salary se ' + inr(-P.bachat) + ' zyada'
                : inr(P.bachat) + ' bachne ka andaza'}
          </b>
          <span>
            {M && M.end < 0
              ? 'Roz ka kharcha ghatao, ya koi bada kharcha aage khiskao.'
              : P.bachat < 0
                ? 'Pichli bachat se kaam chalega, par roz ka kharcha kam karna padega.'
                : goalOk
                  ? 'Bachat goal ' + inr(P.goal) + ' poora. Roz ' + inr(daily) + ' tak kharch kar sakte ho.'
                  : 'Goal ' + inr(P.goal) + ' se ' + inr(P.goal - P.bachat) + ' kam. Roz ka kharcha thoda ghatao.'}
          </span>
        </div>
      )}
      {(P.ending.length > 0 || P.lastEmis.length > 0 || P.ud.late !== 0) && (
        <div className="note">
          {P.ending.length > 0 && <div>🎉 {names(P.ending)} ki EMI is mahine khatam, agle mahine se {inr(P.ending.reduce((s, r) => s + r.a, 0))} bachega.</div>}
          {P.lastEmis.length > 0 && <div>{names(P.lastEmis)}: {nm} mein aakhri EMI.</div>}
          {P.ud.late > 0 && <div>{inr(P.ud.late)} udhaar late hai, yeh hisaab mein nahi joda.</div>}
          {P.ud.late < 0 && <div>Tumhe {inr(-P.ud.late)} lautana late ho gaya, yeh hisaab mein nahi joda.</div>}
        </div>
      )}
      {!M && <p className="sub">Paisa tab mein accounts daaloge toh yahan dikhega ki {nm} end mein kitna paisa haath mein hoga.</p>}
      {M && !data.settings.incomeAcc && <p className="sub">Salary ka account aur tareekh Paisa tab mein set karo, hisaab aur sahi hoga.</p>}
    </div>
  );
}

