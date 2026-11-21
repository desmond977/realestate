import{a as e,n as t,t as n}from"./jsx-runtime-B6doAwFl.js";import{t as r}from"./download-By8LLZBs.js";import{t as i}from"./minus-C2ZaPmUW.js";import{t as a}from"./plus-BxZ8icPj.js";import{t as o}from"./receipt-text-DUVQ2AaO.js";import{t as s}from"./x-C--BNMZ5.js";import{n as c}from"./client-DGVZW9An.js";import{b as l}from"./index-D28w84pm.js";import{t as u}from"./formatters-Do06PLv4.js";var d=e(t(),1),f=n();function p(e,t=!1){return e?new Date(e).toLocaleString(void 0,{year:`numeric`,month:`short`,day:`numeric`,...t?{hour:`2-digit`,minute:`2-digit`}:{}}):`-`}function m(e){return String(e??``).replaceAll(`&`,`&amp;`).replaceAll(`<`,`&lt;`).replaceAll(`>`,`&gt;`).replaceAll(`"`,`&quot;`).replaceAll(`'`,`&#39;`)}function h(e){let t=e?.installment_summary||{},n=e?.payment||{},r=e?.company||{},i=e?.client||{},a=e?.realtor||{},o=e?.property||{},s=e?.allocation||{},l=Number(s.original_price??o.original_price??o.price??s.total_amount??t.total_amount??0),d=Number(s.discount_amount??o.discount_amount??0),f=s.discount_type??o.discount_type,h=Number(s.discount_value??o.discount_value??0),g=Number(s.final_payable_amount??s.total_amount??o.final_payable_amount??t.total_amount??l),_=e?.payment_history||[],v=e?.notes||[],y=Number(t.remaining_balance||0),b=Number(t.progress_percentage||0),x=_.map(e=>`
    <tr>
      <td>${m(p(e.date,!0))}</td>
      <td>${m(u(e.amount))}</td>
      <td>${m(e.method||`-`)}</td>
      <td>${m(String(e.status||``).replaceAll(`_`,` `))}</td>
    </tr>
  `).join(``),S=r.logo?`<img src="${m(c(r.logo))}" alt="${m(r.name||`TerraOps`)}" style="height:54px;width:54px;object-fit:contain;border-radius:8px;margin-bottom:12px;" />`:`<div style="display:inline-block;height:48px;width:48px;border-radius:8px;background:#234832;color:#ffffff;font-size:20px;font-weight:700;line-height:48px;text-align:center;margin-bottom:12px;">${m((r.name||`TerraOps`).charAt(0).toUpperCase())}</div>`;return`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${m(e?.receipt?.number||`Receipt`)}</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      * { box-sizing: border-box; }
      body { margin: 0; background: #f6f7f4; color: #1f2a24; font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.65; }
      .document-page { width: 210mm; min-height: 297mm; margin: 0 auto; background: #ffffff; padding: 22mm 20mm; }
      .letterhead { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 18px; border-bottom: 2px solid #234832; }
      .company-name { margin: 0; color: #234832; font-size: 22px; font-weight: 700; }
      .muted { color: #667267; font-size: 13px; margin: 6px 0 0; }
      .address { color: #667267; font-size: 12px; margin: 10px 0 0; }
      .meta-right { text-align: right; }
      .label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #667267; }
      .value { display: block; margin-top: 4px; font-size: 15px; font-weight: 600; }
      .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 22px; }
      .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 22px; }
      .grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-top: 16px; }
      .card { border: 1px solid #d9dfd8; border-radius: 10px; padding: 16px; }
      .section { margin-top: 22px; }
      table { width: 100%; border-collapse: collapse; margin-top: 14px; }
      th, td { padding: 10px 12px; border-bottom: 1px solid #d9dfd8; text-align: left; }
      th { color: #667267; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; }
      td { font-size: 13px; }
      .pill { display: inline-block; padding: 6px 12px; border-radius: 999px; background: #eaf3ed; color: #234832; font-size: 12px; font-weight: 700; }
      .amount { font-size: 26px; font-weight: 700; color: #234832; }
      .footer-note { margin-top: 32px; padding-top: 12px; border-top: 1px solid #d9dfd8; color: #667267; font-size: 12px; }
      @media print { body { background: #ffffff; } .document-page { width: 210mm; min-height: 297mm; margin: 0; padding: 22mm 20mm; } }
    </style>
  </head>
  <body>
    <main class="document-page">
      <header class="letterhead">
        <div>
          ${S}
          <h1 class="company-name">${m(r.name||`TerraOps`)}</h1>
          ${r.address?`<p class="address">${m(r.address)}</p>`:``}
        </div>
        <div class="meta-right">
          <span class="label">${m(e?.document_type||`Receipt`)}</span>
          <span class="value" style="font-size: 18px; margin-top: 6px;">${m(e?.receipt?.number||`Receipt`)}</span>
          <p class="muted" style="margin-top: 8px;">Generated ${m(p(e?.receipt?.generated_at,!0))}</p>
        </div>
      </header>

      <section class="grid-3">
        <div class="card">
          <span class="label">Client</span>
          <span class="value">${m(i.full_name||`Client`)}</span>
          <p class="muted">${m(i.email||`No email`)}</p>
        </div>
        <div class="card">
          <span class="label">Realtor</span>
          <span class="value">${m(a.full_name||`Direct client`)}</span>
          <p class="muted">${m(a.company_name||`Independent`)}</p>
        </div>
        <div class="card">
          <span class="label">Property</span>
          <span class="value">${m(o.title||`Property`)}</span>
          <p class="muted">${m(o.location||`No location`)}</p>
        </div>
      </section>

      <section class="section">
        <div class="card" style="display: flex; justify-content: space-between; align-items: center; gap: 16px;">
          <div>
            <p class="label">Current payment</p>
            <p class="amount">${m(u(n.amount||0))}</p>
          </div>
          <div class="pill">${m(y>0?`${u(y)} outstanding`:`Fully cleared`)}</div>
        </div>
        <div class="grid-4">
          <div class="card">
            <span class="label">Method</span>
            <span class="value">${m(n.method||`Not specified`)}</span>
          </div>
          <div class="card">
            <span class="label">Paid at</span>
            <span class="value">${m(p(n.paid_at,!0))}</span>
          </div>
          <div class="card">
            <span class="label">Progress</span>
            <span class="value">${m(`${b}%`)}</span>
          </div>
          <div class="card">
            <span class="label">Balance</span>
            <span class="value">${m(u(y))}</span>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="grid-2">
          <div class="card">
            <p class="label">Allocation</p>
            <p class="value">${m(s.reference||`Allocation summary`)}</p>
          </div>
          <div class="card">
            <p class="label">Payment duration</p>
            <p class="value">${m(s.payment_duration_label||`One-time Payment`)}</p>
          </div>
        </div>
        <div class="grid-2">
          <div class="card">
            <p class="label">Original property price</p>
            <p class="value">${m(u(l))}</p>
          </div>
          <div class="card">
            <p class="label">Promotional discount</p>
            <p class="value">${m(f===`percentage`?`${h}% (${u(d)})`:f===`fixed`?u(d):`None`)}</p>
          </div>
          <div class="card">
            <p class="label">Final payable amount</p>
            <p class="value">${m(u(g))}</p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${x}
          </tbody>
        </table>
      </section>

      <p class="footer-note">
        ${v.length?v.map(e=>`<span>${m(e)}</span>`).join(`<br />`):`Thank you for your business.`}
        <br />
        Generated on ${m(p(e?.receipt?.generated_at||new Date().toISOString()))}.
      </p>
    </main>
  </body>
</html>`}function g({receiptDocument:e,loading:t,error:n,onClose:c,receiptHistory:u=[],activeReceiptIndex:p=0,onNavigateReceipt:m}){let g=e?h(e):``,_=(0,d.useRef)(null),v=(0,d.useRef)(null),[y,b]=(0,d.useState)({width:0,height:0}),[x,S]=(0,d.useState)(1),C=(y.width?Math.min(1,y.width/y.pageWidth):1)*x;(0,d.useEffect)(()=>{let e=_.current,t=v.current;if(!e||!t)return;let n=()=>b({width:e.clientWidth-Number.parseFloat(getComputedStyle(e).paddingLeft)-Number.parseFloat(getComputedStyle(e).paddingRight),pageWidth:t.offsetWidth,height:t.offsetHeight}),r=new ResizeObserver(n);return r.observe(e),r.observe(t),n(),()=>r.disconnect()},[g,t,n]);function w(){if(!g)return;let t=new Blob([g],{type:`text/html;charset=utf-8`}),n=window.URL.createObjectURL(t),r=window.document.createElement(`a`);r.href=n,r.download=`receipt_${e?.receipt?.number||`document`}.html`,r.click(),window.URL.revokeObjectURL(n)}return(0,f.jsx)(`div`,{className:`fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-ink/50 px-0 py-0 backdrop-blur-sm sm:px-4 sm:py-6`,children:(0,f.jsxs)(`div`,{className:`mx-auto min-h-screen w-full max-w-[900px] overflow-x-hidden border border-line bg-canvas shadow-2xl sm:min-h-0 sm:rounded-lg`,children:[(0,f.jsxs)(`div`,{className:`receipt-actions sticky top-0 z-10 flex flex-col gap-3 border-b border-line bg-panel px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5`,children:[(0,f.jsxs)(`div`,{className:`flex min-w-0 items-center gap-3`,children:[(0,f.jsx)(`span`,{className:`grid h-10 w-10 place-items-center rounded-md bg-brand/10 text-brand`,children:(0,f.jsx)(o,{size:19})}),(0,f.jsxs)(`div`,{className:`min-w-0`,children:[(0,f.jsx)(`p`,{className:`text-sm font-medium text-brand`,children:`Receipt document`}),(0,f.jsx)(`h3`,{className:`mt-1 break-all text-lg font-semibold text-ink`,children:e?.receipt?.number||`Transaction document`})]})]}),(0,f.jsxs)(`div`,{className:`flex min-w-0 flex-wrap items-center gap-2`,children:[u.length>1?(0,f.jsxs)(`div`,{className:`flex items-center gap-2 rounded-md border border-line bg-white px-2 py-1.5`,children:[(0,f.jsx)(`button`,{type:`button`,onClick:()=>m?.(-1),disabled:p<=0,className:`rounded px-2 py-1 text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40`,children:`Previous`}),(0,f.jsxs)(`span`,{className:`text-sm font-medium text-muted`,children:[p+1,` / `,u.length]}),(0,f.jsx)(`button`,{type:`button`,onClick:()=>m?.(1),disabled:p>=u.length-1,className:`rounded px-2 py-1 text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-40`,children:`Next`})]}):null,(0,f.jsxs)(`div`,{className:`flex items-center gap-1 rounded-md border border-line bg-white p-1`,"aria-label":`Receipt zoom controls`,children:[(0,f.jsx)(`button`,{type:`button`,onClick:()=>S(e=>Math.max(1,e-.25)),disabled:x<=1,className:`rounded p-1.5 text-ink hover:bg-canvas disabled:opacity-40`,"aria-label":`Zoom out`,children:(0,f.jsx)(i,{size:16})}),(0,f.jsxs)(`span`,{className:`min-w-12 text-center text-xs font-medium text-muted`,children:[Math.round(C*100),`%`]}),(0,f.jsx)(`button`,{type:`button`,onClick:()=>S(e=>Math.min(2,e+.25)),disabled:x>=2,className:`rounded p-1.5 text-ink hover:bg-canvas disabled:opacity-40`,"aria-label":`Zoom in`,children:(0,f.jsx)(a,{size:16})})]}),(0,f.jsxs)(`button`,{type:`button`,onClick:w,className:`inline-flex items-center gap-2 rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-dark`,children:[(0,f.jsx)(r,{size:16}),`Download`]}),(0,f.jsx)(`button`,{type:`button`,onClick:c,className:`rounded-md p-2 text-muted hover:bg-canvas`,"aria-label":`Close receipt document`,children:(0,f.jsx)(s,{size:20})})]})]}),t?(0,f.jsxs)(`div`,{className:`flex min-h-[420px] items-center justify-center gap-2 text-sm text-muted`,children:[(0,f.jsx)(l,{size:18,className:`animate-spin`}),`Loading receipt document`]}):n?(0,f.jsx)(`div`,{className:`m-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700`,children:n}):e?(0,f.jsx)(`div`,{ref:_,className:`overflow-auto p-2 sm:p-5`,children:(0,f.jsx)(`div`,{className:`mx-auto`,style:{width:y.pageWidth?`${y.pageWidth*C}px`:`210mm`,height:`${y.height*C}px`},children:(0,f.jsx)(`div`,{ref:v,className:`origin-top-left rounded-md bg-white shadow-sm`,style:{width:`210mm`,transform:`scale(${C})`},dangerouslySetInnerHTML:{__html:g}})})}):null]})})}export{g as t};