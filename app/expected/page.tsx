import ExpectedEditor from "@/components/ExpectedEditor";
import { readExpected } from "@/lib/expected";

export const metadata = { title: "Expected values - LP QA Dashboard" };
export const dynamic = "force-dynamic";

export default async function Expected() {
  const file = await readExpected();
  return (
    <>
      <div className="pagehead">
        <h1>Expected values</h1>
        <p className="muted">The figures every landing page should show: leverage, instrument count and minimum deposit. The agent reads this table at the start of every run (consistency check).</p>
      </div>
      <div className="banner info" role="note">
        <b>How the rules work</b>
        <p>
          Rules are read from the top, and the first rule that fits a page and has a value for a figure decides. <b>Regulator</b> is the page&apos;s regulatory entity.
          <b> Product contains</b> is matched against the Product name in the LP sheet (for example <code>Indices</code> matches &quot;Trade Indices&quot;); <code>*</code> means every other product.
          Put the specific rules first and a <code>*</code> rule last. A blank figure is not checked by that rule. Write figures as you like: <code>1:5000</code>, <code>1:5,000</code> or <code>5000</code> for leverage; <code>10,000+</code> for instruments.
        </p>
        <p>A page whose figure differs from its rule fails the Consistency check and the message quotes the exact phrase. Figures with no rule are still compared with the sibling pages. The leverage compared is the highest 1:N figure on the page.</p>
        <p><b>Example:</b> FSA · Indices · 1:500 &nbsp;|&nbsp; FSA · Oil · 1:200 &nbsp;|&nbsp; FSA · * · 1:5000 · 10,000+</p>
      </div>
      <ExpectedEditor initial={file.rules} updatedAt={file.updatedAt} />
    </>
  );
}
