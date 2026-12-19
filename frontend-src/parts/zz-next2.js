/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */
"use strict";(()=>{var Se=globalThis,Me=Se.ShadowRoot&&(Se.ShadyCSS===void 0||Se.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Ve=Symbol(),kt=new WeakMap,ee=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==Ve)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(Me&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=kt.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&kt.set(t,e))}return e}toString(){return this.cssText}},Ce=r=>new ee(typeof r=="string"?r:r+"",void 0,Ve),d=(r,...e)=>{let t=r.length===1?r[0]:e.reduce((s,i,n)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[n+1],r[0]);return new ee(t,r,Ve)},yt=(r,e)=>{if(Me)r.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),i=Se.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=t.cssText,r.appendChild(s)}},Fe=Me?r=>r:r=>r instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return Ce(t)})(r):r;var{is:rs,defineProperty:is,getOwnPropertyDescriptor:ns,getOwnPropertyNames:as,getOwnPropertySymbols:os,getPrototypeOf:ls}=Object,Re=globalThis,$t=Re.trustedTypes,hs=$t?$t.emptyScript:"",ds=Re.reactiveElementPolyfillSupport,te=(r,e)=>r,Ge={toAttribute(r,e){switch(e){case Boolean:r=r?hs:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,e){let t=r;switch(e){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},zt=(r,e)=>!rs(r,e),_t={attribute:!0,type:String,converter:Ge,reflect:!1,useDefault:!1,hasChanged:zt};Symbol.metadata??=Symbol("metadata"),Re.litPropertyMetadata??=new WeakMap;var L=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=_t){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(e,s,t);i!==void 0&&is(this.prototype,e,i)}}static getPropertyDescriptor(e,t,s){let{get:i,set:n}=ns(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:i,set(o){let c=i?.call(this);n?.call(this,o),this.requestUpdate(e,c,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??_t}static _$Ei(){if(this.hasOwnProperty(te("elementProperties")))return;let e=ls(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(te("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(te("properties"))){let t=this.properties,s=[...as(t),...os(t)];for(let i of s)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,i]of t)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let i=this._$Eu(t,s);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let i of s)t.unshift(Fe(i))}else e!==void 0&&t.push(Fe(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return yt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:Ge).toAttribute(t,s.type);this._$Em=e,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(e,t){let s=this.constructor,i=s._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:Ge;this._$Em=i;let c=o.fromAttribute(t,n.type);this[i]=c??this._$Ej?.get(i)??c,this._$Em=null}}requestUpdate(e,t,s,i=!1,n){if(e!==void 0){let o=this.constructor;if(i===!1&&(n=this[e]),s??=o.getPropertyOptions(e),!((s.hasChanged??zt)(n,t)||s.useDefault&&s.reflect&&n===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:i,wrapped:n},o){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),n!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:o}=n,c=this[i];o!==!0||this._$AL.has(i)||c===void 0||this.C(i,void 0,n,c)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};L.elementStyles=[],L.shadowRootOptions={mode:"open"},L[te("elementProperties")]=new Map,L[te("finalized")]=new Map,ds?.({ReactiveElement:L}),(Re.reactiveElementVersions??=[]).push("2.1.2");var tt=globalThis,Et=r=>r,Le=tt.trustedTypes,At=Le?Le.createPolicy("lit-html",{createHTML:r=>r}):void 0,Tt="$lit$",H=`lit$${Math.random().toFixed(9).slice(2)}$`,Nt="?"+H,cs=`<${Nt}>`,D=document,re=()=>D.createComment(""),ie=r=>r===null||typeof r!="object"&&typeof r!="function",st=Array.isArray,ps=r=>st(r)||typeof r?.[Symbol.iterator]=="function",Ze=`[ 	
\f\r]`,se=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,St=/-->/g,Mt=/>/g,U=RegExp(`>|${Ze}(?:([^\\s"'>=/]+)(${Ze}*=${Ze}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Ct=/'/g,Rt=/"/g,Ht=/^(?:script|style|textarea|title)$/i,rt=r=>(e,...t)=>({_$litType$:r,strings:e,values:t}),a=rt(1),M=rt(2),Us=rt(3),T=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),Lt=new WeakMap,O=D.createTreeWalker(D,129);function Pt(r,e){if(!st(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return At!==void 0?At.createHTML(e):e}var us=(r,e)=>{let t=r.length-1,s=[],i,n=e===2?"<svg>":e===3?"<math>":"",o=se;for(let c=0;c<t;c++){let f=r[c],g,b,m=-1,x=0;for(;x<f.length&&(o.lastIndex=x,b=o.exec(f),b!==null);)x=o.lastIndex,o===se?b[1]==="!--"?o=St:b[1]!==void 0?o=Mt:b[2]!==void 0?(Ht.test(b[2])&&(i=RegExp("</"+b[2],"g")),o=U):b[3]!==void 0&&(o=U):o===U?b[0]===">"?(o=i??se,m=-1):b[1]===void 0?m=-2:(m=o.lastIndex-b[2].length,g=b[1],o=b[3]===void 0?U:b[3]==='"'?Rt:Ct):o===Rt||o===Ct?o=U:o===St||o===Mt?o=se:(o=U,i=void 0);let S=o===U&&r[c+1].startsWith("/>")?" ":"";n+=o===se?f+cs:m>=0?(s.push(g),f.slice(0,m)+Tt+f.slice(m)+H+S):f+H+(m===-2?c:S)}return[Pt(r,n+(r[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},ne=class r{constructor({strings:e,_$litType$:t},s){let i;this.parts=[];let n=0,o=0,c=e.length-1,f=this.parts,[g,b]=us(e,t);if(this.el=r.createElement(g,s),O.currentNode=this.el.content,t===2||t===3){let m=this.el.content.firstChild;m.replaceWith(...m.childNodes)}for(;(i=O.nextNode())!==null&&f.length<c;){if(i.nodeType===1){if(i.hasAttributes())for(let m of i.getAttributeNames())if(m.endsWith(Tt)){let x=b[o++],S=i.getAttribute(m).split(H),q=/([.?@])?(.*)/.exec(x);f.push({type:1,index:n,name:q[2],strings:S,ctor:q[1]==="."?Je:q[1]==="?"?Ye:q[1]==="@"?Qe:V}),i.removeAttribute(m)}else m.startsWith(H)&&(f.push({type:6,index:n}),i.removeAttribute(m));if(Ht.test(i.tagName)){let m=i.textContent.split(H),x=m.length-1;if(x>0){i.textContent=Le?Le.emptyScript:"";for(let S=0;S<x;S++)i.append(m[S],re()),O.nextNode(),f.push({type:2,index:++n});i.append(m[x],re())}}}else if(i.nodeType===8)if(i.data===Nt)f.push({type:2,index:n});else{let m=-1;for(;(m=i.data.indexOf(H,m+1))!==-1;)f.push({type:7,index:n}),m+=H.length-1}n++}}static createElement(e,t){let s=D.createElement("template");return s.innerHTML=e,s}};function K(r,e,t=r,s){if(e===T)return e;let i=s!==void 0?t._$Co?.[s]:t._$Cl,n=ie(e)?void 0:e._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(r),i._$AT(r,t,s)),s!==void 0?(t._$Co??=[])[s]=i:t._$Cl=i),i!==void 0&&(e=K(r,i._$AS(r,e.values),i,s)),e}var Xe=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,i=(e?.creationScope??D).importNode(t,!0);O.currentNode=i;let n=O.nextNode(),o=0,c=0,f=s[0];for(;f!==void 0;){if(o===f.index){let g;f.type===2?g=new ae(n,n.nextSibling,this,e):f.type===1?g=new f.ctor(n,f.name,f.strings,this,e):f.type===6&&(g=new et(n,this,e)),this._$AV.push(g),f=s[++c]}o!==f?.index&&(n=O.nextNode(),o++)}return O.currentNode=D,i}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},ae=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,i){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=K(this,e,t),ie(e)?e===l||e==null||e===""?(this._$AH!==l&&this._$AR(),this._$AH=l):e!==this._$AH&&e!==T&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):ps(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==l&&ie(this._$AH)?this._$AA.nextSibling.data=e:this.T(D.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,i=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=ne.createElement(Pt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(t);else{let n=new Xe(i,this),o=n.u(this.options);n.p(t),this.T(o),this._$AH=n}}_$AC(e){let t=Lt.get(e.strings);return t===void 0&&Lt.set(e.strings,t=new ne(e)),t}k(e){st(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,i=0;for(let n of e)i===t.length?t.push(s=new r(this.O(re()),this.O(re()),this,this.options)):s=t[i],s._$AI(n),i++;i<t.length&&(this._$AR(s&&s._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Et(e).nextSibling;Et(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},V=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,i,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(e,t=this,s,i){let n=this.strings,o=!1;if(n===void 0)e=K(this,e,t,0),o=!ie(e)||e!==this._$AH&&e!==T,o&&(this._$AH=e);else{let c=e,f,g;for(e=n[0],f=0;f<n.length-1;f++)g=K(this,c[s+f],t,f),g===T&&(g=this._$AH[f]),o||=!ie(g)||g!==this._$AH[f],g===l?e=l:e!==l&&(e+=(g??"")+n[f+1]),this._$AH[f]=g}o&&!i&&this.j(e)}j(e){e===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Je=class extends V{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===l?void 0:e}},Ye=class extends V{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==l)}},Qe=class extends V{constructor(e,t,s,i,n){super(e,t,s,i,n),this.type=5}_$AI(e,t=this){if((e=K(this,e,t,0)??l)===T)return;let s=this._$AH,i=e===l&&s!==l||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,n=e!==l&&(s===l||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},et=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){K(this,e)}};var fs=tt.litHtmlPolyfillSupport;fs?.(ne,ae),(tt.litHtmlVersions??=[]).push("3.3.3");var Ut=(r,e,t)=>{let s=t?.renderBefore??e,i=s._$litPart$;if(i===void 0){let n=t?.renderBefore??null;s._$litPart$=i=new ae(e.insertBefore(re(),n),n,void 0,t??{})}return i._$AI(r),i};var it=globalThis,h=class extends L{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ut(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return T}};h._$litElement$=!0,h.finalized=!0,it.litElementHydrateSupport?.({LitElement:h});var ms=it.litElementPolyfillSupport;ms?.({LitElement:h});(it.litElementVersions??=[]).push("4.2.2");function p(r,e){customElements.get(r)||customElements.define(r,e)}var oe=class extends h{constructor(){super(),this.version=""}render(){return a`<b>next2</b><span>Werkzeug bereit${this.version?a` · ${this.version}`:""}</span>`}};oe.properties={version:{type:String}},oe.styles=d`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;p("sw-hallo",oe);var Te={dunkel:{grund:"#0b0f15",flaeche1:"#121821",flaeche2:"#18202b",flaeche3:"#202a37",linie:"rgba(255,255,255,.07)",linie2:"rgba(255,255,255,.12)",text:"#e8eef7",leise:"#8b98ab",leiser:"#5d6a7d"},hell:{grund:"#eef2f7",flaeche1:"#ffffff",flaeche2:"#f3f6fa",flaeche3:"#e3e8ef",linie:"rgba(15,23,42,.08)",linie2:"rgba(15,23,42,.14)",text:"#0f172a",leise:"#5b6b80",leiser:"#94a3b8"}},Ne={dunkel:{akzent:"#2dd4bf","auf-akzent":"#042f2a",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c"},hell:{akzent:"#0d9488","auf-akzent":"#ffffff",sonne:"#b45309",gut:"#047857",schlecht:"#dc2626",info:"#2563eb",warnung:"#c2410c"}},nt={st:"#6f97e8",gr:"#60a5fa",fh:"#fb923c",ww:"#f87171",en:"#facc15",gs:"#fbbf24",lu:"#67e8f9",rb:"#c4b5fd",wp:"#ef4444",ev:"#60a5fa",wx:"#38bdf8",ga:"#4ade80",sf:"#f43f5e",pl:"#06b6d4",bt:"#a78bfa",dt:"#e879f9",wa:"#94a3b8",sp:"#fde047",mu:"#84cc16",li:"#fde68a",ef:"#2dd4bf",ab:"#34d399",sr:"#c084fc",mk:"#f472b6"},He={familie:'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',anzeige:"700 40px/1.1",titel:"700 24px/1.2",abschnitt:"600 17px/1.3",text:"500 14px/1.45",klein:"500 12px/1.4",etikett:"700 10.5px/1.3"},at={1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px",12:"48px"},ot={chip:"999px",knopf:"12px",karte:"18px",flaeche:"22px"},Ot={dunkel:{ebene1:"0 4px 14px rgba(0,0,0,.25)",ebene2:"0 12px 30px rgba(0,0,0,.5)"},hell:{ebene1:"0 2px 8px rgba(15,23,42,.06)",ebene2:"0 12px 30px rgba(15,23,42,.14)"}},lt={schnell:"120ms",normal:"220ms",ruhig:"600ms",kurve:"cubic-bezier(.2,.8,.2,1)"},ht=(r,e)=>`--sw-${r}: var(--sw-thema-${r}, ${e});`,C=(r,e="")=>Object.entries(r).map(([t,s])=>ht(e+t,s)).join(`
  `),gs=Object.entries(He).filter(([r])=>r!=="familie").map(([r,e])=>ht(`schrift-${r}`,`${e} var(--sw-schrift-familie)`)).join(`
  `),Pe=`
:host {
  ${C(Te.dunkel)}
  ${C(Ne.dunkel)}
  ${C(nt,"modul-")}
  ${ht("schrift-familie",He.familie)}
  ${gs}
  ${C(at,"abstand-")}
  ${C(ot,"rund-")}
  ${C(Ot.dunkel,"schatten-")}
  ${C(lt,"zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${C(Te.hell)}
  ${C(Ne.hell)}
  ${C(Ot.hell,"schatten-")}
  color-scheme: light;
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`,Dt=d`${Ce(Pe)}`,Bt=[...Pe.matchAll(/(--sw-[a-z0-9-]+):/g)].map(r=>r[1]).filter((r,e,t)=>t.indexOf(r)===e);var le=class extends h{constructor(){super(),this.hell=!1}render(){return a`<slot></slot>`}};le.properties={hell:{type:Boolean,reflect:!0}},le.styles=[Dt,d`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];p("sw-wurzel",le);var Ue=class extends h{render(){let e=t=>a`<div class="feld"><i style="background:var(--sw-${t})"></i><b>${t}</b><small>--sw-${t}</small></div>`;return a`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(Te.dunkel).map(e)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(Ne.dunkel).map(e)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(nt).map(t=>a`<span class="modul" style="border-color:var(--sw-modul-${t})">${t}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(He).filter(t=>t!=="familie").map(t=>a`<div><code>${t}</code><span style="font:var(--sw-schrift-${t})${t==="etikett"?";letter-spacing:.12em;text-transform:uppercase":""}">${t==="anzeige"?"71 %":"Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(at).map(t=>a`<i class="ab" style="width:var(--sw-abstand-${t});height:var(--sw-abstand-${t})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(ot).map(t=>a`<div class="rund" style="border-radius:var(--sw-rund-${t})">${t}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(lt).map(([t,s])=>t==="kurve"?l:a`<span>${t} ${s}</span>`)}</div>
          </section>
        </div>
      </div>`}};Ue.styles=d`
    :host { display: block; padding: var(--sw-abstand-6); }
    h2 { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 0 0 var(--sw-abstand-3); }
    section { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: var(--sw-abstand-4); margin-bottom: var(--sw-abstand-4); box-shadow: var(--sw-schatten-ebene1); }
    .reihe { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); }
    .feld { width: 96px; }
    .feld i { display: block; height: 44px; border-radius: var(--sw-rund-knopf); border: 1px solid var(--sw-linie2); }
    .feld b { display: block; font: var(--sw-schrift-klein); font-weight: 700; margin-top: var(--sw-abstand-1); }
    .feld small { font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .modul { display: flex; align-items: center; gap: var(--sw-abstand-2); font: var(--sw-schrift-klein); padding: var(--sw-abstand-1) var(--sw-abstand-2); border-left: 4px solid; border-radius: 8px; background: var(--sw-flaeche2); }
    .schrift div { display: flex; align-items: baseline; gap: var(--sw-abstand-4); padding: var(--sw-abstand-1) 0; border-bottom: 1px solid var(--sw-linie); }
    .schrift code { width: 110px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .ab { background: color-mix(in srgb, var(--sw-akzent) 35%, transparent); border: 1px solid var(--sw-akzent); }
    .rund { width: 84px; height: 44px; border: 1.5px solid var(--sw-akzent); display: grid; place-items: center; font: var(--sw-schrift-klein); color: var(--sw-akzent); }
    .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sw-abstand-4); }
    @media (max-width: 700px) { .zwei { grid-template-columns: minmax(0, 1fr); } .schrift code { width: 80px; } }
  `;p("sw-token-tafel",Ue);var Oe=class extends h{render(){return a`<slot></slot>`}};Oe.styles=d`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;p("sw-etikett",Oe);var $=r=>r&&r!=="neutral"?`var(--sw-${r})`:"var(--sw-leise)",v=d`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;function w(r,e,t={}){r.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}var he=class extends h{constructor(){super(),this.art="neutral",this.punkt=!1}updated(){this.style.setProperty("--c",$(this.art))}render(){return a`${this.punkt?a`<i></i>`:""}<slot></slot>`}};he.properties={art:{type:String,reflect:!0},punkt:{type:Boolean}},he.styles=d`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;p("sw-chip",he);var Wt={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},It=r=>(...e)=>({_$litDirective$:r,values:e}),De=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,s){this._$Ct=e,this._$AM=t,this._$Ci=s}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var de=class extends De{constructor(e){if(super(e),this.it=l,e.type!==Wt.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===l||e==null)return this._t=void 0,this.it=e;if(e===T)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};de.directiveName="unsafeHTML",de.resultType=1;var _=It(de);var dt=null;function qt(r,e){if(!dt){let t=customElements.get("fenster-heizung-panel");if(!t)return"";dt=Object.create(t.prototype)}try{return dt._gx(r,e)||""}catch{return""}}var ce=class extends h{constructor(){super(),this.name="",this.groesse=24}render(){let e=qt(this.name,this.groesse);return e?a`${_(e)}`:a`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${l}`}};ce.properties={name:{type:String},groesse:{type:Number}},ce.styles=d`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;p("sw-symbol",ce);var pe=class extends h{constructor(){super(),this.art="normal",this.gesperrt=!1,this.symbol="",this.klein=!1}_klick(e){this.gesperrt&&(e.stopPropagation(),e.preventDefault())}render(){return a`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt?"true":"false"} @click=${this._klick}>${this.symbol?a`<sw-symbol name=${this.symbol} groesse=${this.klein?16:20}></sw-symbol>`:l}<slot></slot></button>`}};pe.properties={art:{type:String,reflect:!0},gesperrt:{type:Boolean,reflect:!0},symbol:{type:String},klein:{type:Boolean,reflect:!0}},pe.styles=[v,d`
    :host { display: inline-flex; }
    button { display: inline-flex; align-items: center; gap: var(--sw-abstand-2); height: 36px; padding: 0 16px; border-radius: var(--sw-rund-knopf);
      font: var(--sw-schrift-text); font-weight: 600; cursor: pointer; border: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); color: var(--sw-text);
      transition: background var(--sw-zeit-schnell) var(--sw-zeit-kurve), transform var(--sw-zeit-schnell); }
    button:hover { background: var(--sw-flaeche3); }
    button:active { transform: scale(.98); }
    :host([klein]) button { height: 28px; padding: 0 12px; font: var(--sw-schrift-klein); font-weight: 600; }
    :host([art="haupt"]) button { background: var(--sw-akzent); border-color: var(--sw-akzent); color: var(--sw-auf-akzent); }
    :host([art="haupt"]) button:hover { background: color-mix(in srgb, var(--sw-akzent) 88%, #fff); }
    :host([art="leise"]) button { background: transparent; }
    :host([art="gefahr"]) button { color: var(--sw-schlecht); border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: transparent; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; transform: none; }
  `];p("sw-knopf",pe);var ue=class extends h{constructor(){super(),this.optionen=[],this.wert="",this.beschriftung=""}_setze(e){e!==this.wert&&(this.wert=e,w(this,"sw-wechsel",{wert:e}))}_taste(e){let t=this.optionen.findIndex(n=>n.wert===this.wert),s=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(!s||!this.optionen.length)return;e.preventDefault();let i=this.optionen[(t+s+this.optionen.length)%this.optionen.length];this._setze(i.wert),this.updateComplete.then(()=>this.renderRoot.querySelector('[aria-checked="true"]')?.focus())}render(){return a`<div role="radiogroup" aria-label=${this.beschriftung||"Auswahl"} @keydown=${this._taste}>${this.optionen.map(e=>a`
      <button role="radio" aria-checked=${e.wert===this.wert?"true":"false"} tabindex=${e.wert===this.wert?0:-1} @click=${()=>this._setze(e.wert)}>${e.text}</button>`)}</div>`}};ue.properties={optionen:{type:Array},wert:{type:String,reflect:!0},beschriftung:{type:String}},ue.styles=[v,d`
    :host { display: inline-flex; }
    div { display: flex; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { background: var(--sw-flaeche3); color: var(--sw-text); }
  `];p("sw-umschalter",ue);var fe=class extends h{constructor(){super(),this.an=!1,this.gesperrt=!1,this.beschriftung=""}_um(){this.gesperrt||(this.an=!this.an,w(this,"sw-wechsel",{an:this.an}))}render(){return a`<button role="switch" aria-checked=${this.an?"true":"false"} aria-label=${this.beschriftung||"Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`}};fe.properties={an:{type:Boolean,reflect:!0},gesperrt:{type:Boolean,reflect:!0},beschriftung:{type:String}},fe.styles=[v,d`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: var(--sw-leise);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-akzent); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];p("sw-schalter",fe);var me=class extends h{constructor(){super(),this.titel="",this.symbol="",this.wert="",this.einheit="",this.art="neutral",this.zustand="normal",this.hinweis="",this.aktion="",this.unter=""}_aktion(){w(this,"sw-aktion",{titel:this.titel,zustand:this.zustand})}_kopf(){return a`<div class="h">${this.symbol?a`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>`:l}<span>${this.titel}</span></div>`}render(){let e=this.zustand;return e==="laedt"?a`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`:e==="fehler"?a`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis||"Kein Wert"}</div>${this.aktion?a`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>`:l}</div>`:e==="leer"?a`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis||"Noch nicht eingerichtet."}</div>
        ${this.aktion?a`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>`:l}</div>`:a`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art==="neutral"?"var(--sw-text)":$(this.art)}">${this.wert}${this.einheit?a`<small>${this.einheit}</small>`:l}</div>
      ${this.unter?a`<div class="u">${this.unter}</div>`:l}<slot name="verlauf"></slot></div>`}};me.properties={titel:{type:String},symbol:{type:String},wert:{type:String},einheit:{type:String},art:{type:String},zustand:{type:String,reflect:!0},hinweis:{type:String},aktion:{type:String},unter:{type:String}},me.styles=d`
    :host { display: block; }
    .k { background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 14px 16px;
      display: flex; flex-direction: column; gap: 6px; min-height: 132px; box-sizing: border-box; }
    :host([zustand="fehler"]) .k { border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); }
    :host([zustand="leer"]) .k { border-style: dashed; }
    .h { display: flex; align-items: center; gap: 10px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); min-height: 26px; }
    .w { font: var(--sw-schrift-anzeige); font-size: 28px; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
    .w small { font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-leise); margin-left: 3px; }
    .u { font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .f { font: var(--sw-schrift-klein); color: var(--sw-schlecht); }
    .l { font: var(--sw-schrift-text); color: var(--sw-leise); }
    .sk { border-radius: 8px; background: linear-gradient(90deg, var(--sw-flaeche2), var(--sw-flaeche3), var(--sw-flaeche2)); background-size: 200% 100%;
      animation: glanz 1.4s linear infinite; }
    @keyframes glanz { to { background-position: -200% 0; } }
    @media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
    ::slotted([slot="verlauf"]) { display: block; margin-top: auto; }
    sw-knopf { margin-top: auto; align-self: flex-start; }
  `;p("sw-kennzahl",me);var ge=class extends h{constructor(){super(),this.symbol="",this.titel="",this.unter="",this.wert="",this.oeffnen=!1}_los(){this.oeffnen&&w(this,"sw-oeffnen",{titel:this.titel})}_taste(e){this.oeffnen&&(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),this._los())}render(){return a`<div class="z" role=${this.oeffnen?"button":"listitem"} tabindex=${this.oeffnen?0:-1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol?a`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>`:l}
      <div class="t"><b>${this.titel}</b>${this.unter?a`<small>${this.unter}</small>`:l}</div>
      ${this.wert?a`<span class="w">${this.wert}</span>`:l}<slot name="ende"></slot>${this.oeffnen?a`<span class="p" aria-hidden="true">›</span>`:l}</div>`}};ge.properties={symbol:{type:String},titel:{type:String},unter:{type:String},wert:{type:String},oeffnen:{type:Boolean,reflect:!0}},ge.styles=[v,d`
    :host { display: block; }
    .z { display: flex; align-items: center; gap: 12px; padding: 10px 0; min-height: 44px; box-sizing: border-box; }
    :host([oeffnen]) .z { cursor: pointer; border-radius: 10px; }
    :host([oeffnen]) .z:hover { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    .t { flex: 1; min-width: 0; }
    b { display: block; font: var(--sw-schrift-text); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .w { font: var(--sw-schrift-abschnitt); font-variant-numeric: tabular-nums; }
    .p { color: var(--sw-leise); font-size: 18px; line-height: 1; }
    ::slotted([slot="ende"]) { flex: none; }
  `];p("sw-zeile",ge);var be=class extends h{constructor(){super(),this.titel=""}render(){return a`${this.titel?a`<div class="e">${this.titel}</div>`:l}<div role="list"><slot></slot></div>`}};be.properties={titel:{type:String}},be.styles=d`
    :host { display: block; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;p("sw-liste",be);var we=class extends h{constructor(){super(),this.wert=0,this.art="akzent",this.groesse=80,this.text="",this.symbol="",this.beschriftung=""}render(){let e=this.groesse,t=Math.max(4,Math.round(e*.11)),s=(e-t)/2,i=2*Math.PI*s,n=Math.max(0,Math.min(100,Number(this.wert)||0)),o=i*n/100;return a`<svg width=${e} height=${e} viewBox="0 0 ${e} ${e}" role="img" aria-label=${this.beschriftung||`${Math.round(n)} %`}>
        ${M`<circle cx=${e/2} cy=${e/2} r=${s} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${t}></circle>
        <circle class="v" cx=${e/2} cy=${e/2} r=${s} fill="none" stroke=${$(this.art)} stroke-width=${t} stroke-linecap="round" stroke-dasharray="${o} ${i}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(e*.24)}px">${this.symbol?a`<sw-symbol name=${this.symbol} groesse=${Math.round(e*.5)}></sw-symbol>`:this.text||l}</div>`}};we.properties={wert:{type:Number},art:{type:String},groesse:{type:Number},text:{type:String},symbol:{type:String},beschriftung:{type:String}},we.styles=d`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;p("sw-ring",we);var ve=class extends h{constructor(){super(),this.zustand="leer",this.symbol="",this.titel="",this.text="",this.aktion=""}render(){let e=this.zustand;return a`<div class="b" role=${e==="fehler"?"alert":"status"} aria-busy=${e==="laedt"?"true":"false"}>
      ${e==="laedt"?a`<span class="dreh" aria-hidden="true"></span>`:this.symbol?a`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>`:l}
      <b>${this.titel||(e==="laedt"?"Lädt …":e==="fehler"?"Das hat nicht geklappt":"Noch leer")}</b>
      ${this.text?a`<p>${this.text}</p>`:l}
      ${this.aktion&&e!=="laedt"?a`<sw-knopf art=${e==="leer"?"haupt":"normal"} @click=${()=>w(this,"sw-aktion",{zustand:e})}>${this.aktion}</sw-knopf>`:l}</div>`}};ve.properties={zustand:{type:String,reflect:!0},symbol:{type:String},titel:{type:String},text:{type:String},aktion:{type:String}},ve.styles=d`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: color-mix(in srgb, var(--sw-flaeche1) 60%, transparent); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;p("sw-bereich",ve);function Kt(r){if(!(r>0))return 1;let e=Math.pow(10,Math.floor(Math.log10(r))),t=r/e;return(t<=1?1:t<=2?2:t<=2.5?2.5:t<=5?5:10)*e}var jt=(r,e)=>r.toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:e}),xe=class extends h{constructor(){super(),this.typ="balken",this.beschriftungen=[],this.reihen=[],this.gestapelt=!1,this.einheit="",this.hoehe=200,this.dezimal=1,this.auswahl=-1,this.titel="",this._b=600}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(e=>{let t=Math.round(e[0].contentRect.width);t>0&&t!==this._b&&(this._b=t)}),this._ro.observe(this)}disconnectedCallback(){this._ro?.disconnect(),super.disconnectedCallback()}willUpdate(e){e.has("beschriftungen")&&this.auswahl>=this.beschriftungen.length&&(this.auswahl=-1)}_waehle(e){let t=this.beschriftungen.length,s=e<0||e>=t?-1:e;s!==this.auswahl&&(this.auswahl=s,w(this,"sw-auswahl",{index:s}))}_taste(e){let t=this.beschriftungen.length;if(t)if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();let s=e.key==="ArrowRight"?1:-1;this._waehle(this.auswahl<0?s>0?0:t-1:Math.max(0,Math.min(t-1,this.auswahl+s)))}else e.key==="Escape"&&this._waehle(-1)}render(){let e=this.beschriftungen.length,t=this.reihen||[],s=38,i=Math.max(120,this._b-s),n=this.hoehe,o=8,c=u=>t.reduce((k,z)=>k+Math.max(0,z.werte[u]??0),0),f=this.gestapelt?Math.max(0,...Array.from({length:e},(u,k)=>c(k))):Math.max(0,...t.flatMap(u=>u.werte.map(k=>k??0))),g=Kt(f),b=u=>o+(n-o)*(1-u/g),m=e?i/e:i,x=[];for(let u of[0,.5,1])x.push(M`<line x1="0" x2=${i} y1=${b(g*u)} y2=${b(g*u)} stroke="var(--sw-linie)" stroke-width="1"></line>`);if(this.typ==="balken"){let u=this.gestapelt?1:Math.max(1,t.length),k=Math.max(2,m*.62/u);for(let z=0;z<e;z++){let P=0;t.forEach((E,R)=>{let j=Math.max(0,E.werte[z]??0);if(!j)return;let ts=z*m+(m-k*u)/2+(this.gestapelt?0:R*k),xt=this.gestapelt?b(P+j):b(j),ss=(this.gestapelt?b(P):b(0))-xt;P+=this.gestapelt?j:0,x.push(M`<rect x=${ts} y=${xt} width=${k-(this.gestapelt?0:1)} height=${Math.max(0,ss)} rx=${Math.min(4,k/3)} fill=${$(E.art)} opacity=${this.auswahl>=0&&this.auswahl!==z?.45:1}></rect>`)})}}else t.forEach((u,k)=>{let z="",P=!1;if(u.werte.forEach((E,R)=>{if(E==null){P=!1;return}z+=`${P?"L":"M"}${(R+.5)*m},${b(E)} `,P=!0}),k===0&&t.length===1&&z){let E=u.werte.map((R,j)=>R==null?null:[(j+.5)*m,b(R)]).filter(Boolean);E.length>1&&x.push(M`<path d="M${E[0][0]},${b(0)} ${E.map(R=>`L${R[0]},${R[1]}`).join(" ")} L${E[E.length-1][0]},${b(0)} Z" fill=${$(u.art)} opacity="0.14"></path>`)}x.push(M`<path d=${z} fill="none" stroke=${$(u.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`),this.auswahl>=0&&u.werte[this.auswahl]!=null&&x.push(M`<circle cx=${(this.auswahl+.5)*m} cy=${b(u.werte[this.auswahl])} r="5" fill=${$(u.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`)});this.auswahl>=0&&x.push(M`<line x1=${(this.auswahl+.5)*m} x2=${(this.auswahl+.5)*m} y1=${o} y2=${n} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);for(let u=0;u<e;u++)x.push(M`<rect class="f" x=${u*m} y="0" width=${m} height=${n} @click=${()=>this._waehle(u===this.auswahl?-1:u)} @pointerenter=${k=>{k.pointerType==="mouse"&&this._waehle(u)}}></rect>`);let S=Math.max(1,Math.ceil(e/7)),q=this.beschriftungen.map((u,k)=>[u,k]).filter(([,u])=>u%S===0||u===e-1),Q=this.auswahl,Qt=s+(Q+.5)*m,es=Math.min(Math.max(Qt,80),this._b-80);return a`
      ${t.length>1?a`<div class="leg">${t.map(u=>a`<span><i style="background:${$(u.art)}"></i>${u.name}</span>`)}</div>`:l}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel||"Diagramm"} @keydown=${this._taste} @pointerleave=${u=>{u.pointerType==="mouse"&&this._waehle(-1)}}>
        ${[0,.5,1].map(u=>a`<span class="y" style="top:${b(g*u)}px">${jt(g*u,g<10?1:0)}</span>`)}
        <svg width=${this._b} height=${n} viewBox="${-s} 0 ${this._b} ${n}">${x}</svg>
        ${Q>=0?a`<div class="tip" style="left:${es}px" role="status"><b>${this.beschriftungen[Q]}</b>${t.map(u=>a`<div><i style="background:${$(u.art)}"></i>${u.name}: ${u.werte[Q]==null?"–":`${jt(u.werte[Q],this.dezimal)} ${this.einheit}`}</div>`)}</div>`:l}
      </div>
      <div class="x">${q.map(([u,k])=>a`<span style="left:${s+(k+.5)*m}px">${u}</span>`)}</div>`}};xe.properties={typ:{type:String},beschriftungen:{type:Array},reihen:{type:Array},gestapelt:{type:Boolean},einheit:{type:String},hoehe:{type:Number},dezimal:{type:Number},auswahl:{type:Number},titel:{type:String},_b:{state:!0}},xe.styles=[v,d`
    :host { display: block; min-width: 0; contain: inline-size; }
    .d { position: relative; outline-offset: 4px; border-radius: 8px; }
    svg { display: block; overflow: visible; }
    .y { position: absolute; left: 0; font: var(--sw-schrift-klein); color: var(--sw-leiser); transform: translateY(-50%); }
    .x { position: relative; height: 16px; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 6px; }
    .x span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .tip { position: absolute; top: 4px; transform: translateX(-50%); background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); border-radius: 10px;
      padding: 8px 10px; font: var(--sw-schrift-klein); white-space: nowrap; box-shadow: var(--sw-schatten-ebene2); pointer-events: none; z-index: 2; }
    .tip b { display: block; margin-bottom: 2px; }
    .tip i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
    .leg { display: flex; gap: 14px; flex-wrap: wrap; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-bottom: 8px; }
    .leg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
    rect.f { fill: transparent; cursor: pointer; }
  `];p("sw-diagramm",xe);var bs='button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';function ws(r){let e=[],t=s=>{let i=s instanceof HTMLSlotElement?s.assignedElements({flatten:!0}):Array.from(s.children);for(let n of i){let o=n;o.matches?.(bs)&&!o.hasAttribute("inert")&&o.offsetParent!==null&&e.push(o),o.shadowRoot&&t(o.shadowRoot),t(o)}};return t(r),[...new Set(e)]}var ke=class extends h{constructor(){super();this._vorher=null;this._mq=window.matchMedia("(max-width: 640px)");this._mqH=()=>{this._schmal=this._mq.matches};this._start=-1;this._taste=t=>{if(!this.offen)return;if(t.key==="Escape"){t.stopPropagation(),t.preventDefault(),this.schliessen();return}if(t.key!=="Tab")return;let s=ws(this.renderRoot);if(!s.length)return;let i=document.activeElement;for(;i&&i.shadowRoot?.activeElement;)i=i.shadowRoot.activeElement;let n=s.indexOf(i);t.preventDefault(),s[(n+(t.shiftKey?-1:1)+s.length)%s.length].focus()};this.offen=!1,this.titel="",this.unten=!1,this.breite=470,this._schmal=!1,this._zug=0}connectedCallback(){super.connectedCallback(),this._mq.addEventListener("change",this._mqH),this._mqH(),document.addEventListener("keydown",this._taste,!0)}disconnectedCallback(){this._mq.removeEventListener("change",this._mqH),document.removeEventListener("keydown",this._taste,!0),super.disconnectedCallback()}updated(t){if(t.has("offen"))if(this.offen){let s=document.activeElement;for(;s&&s.shadowRoot?.activeElement;)s=s.shadowRoot.activeElement;this._vorher=s||null,requestAnimationFrame(()=>this.renderRoot.querySelector(".b")?.focus({preventScroll:!0}))}else t.get("offen")===!0&&(this._zug=0,this._vorher?.focus?.())}schliessen(){this.offen&&(this.offen=!1,w(this,"sw-schliessen"))}_ab(t){this._start=t.clientY,t.target.setPointerCapture?.(t.pointerId)}_zieh(t){this._start>=0&&(this._zug=Math.max(0,t.clientY-this._start))}_los(){this._start<0||(this._start=-1,this._zug>80?this.schliessen():this._zug=0)}render(){let t=this.unten||this._schmal;return a`<div class="hg" @click=${()=>this.schliessen()}></div>
      <div class="b ${t?"unten":"seite"}" tabindex="-1" role="dialog" aria-modal="true" aria-label=${this.titel||"Blatt"} style="--breite:${this.breite}px;--zug:${this._zug}px">
        ${t?a`<div class="griff" aria-hidden="true" @pointerdown=${this._ab} @pointermove=${this._zieh} @pointerup=${this._los} @pointercancel=${this._los}></div>`:l}
        <div class="k"><slot name="symbol"></slot><b>${this.titel}</b><button class="x" aria-label="Schließen" @click=${()=>this.schliessen()}>✕</button></div>
        <div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`}};ke.properties={offen:{type:Boolean,reflect:!0},titel:{type:String},unten:{type:Boolean,reflect:!0},breite:{type:Number},_schmal:{state:!0},_zug:{state:!0}},ke.styles=[v,d`
    :host { position: fixed; inset: 0; z-index: 50; pointer-events: none; visibility: hidden; transition: visibility 0s linear var(--sw-zeit-normal); }
    :host([offen]) { pointer-events: auto; visibility: visible; transition: none; }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.55); opacity: 0; transition: opacity var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    :host([offen]) .hg { opacity: 1; }
    .b { position: absolute; display: flex; flex-direction: column; background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: var(--sw-schatten-ebene2);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve); font: var(--sw-schrift-text); }
    .b.seite { top: 0; right: 0; bottom: 0; width: min(var(--breite), 100vw); border-left: 1px solid var(--sw-linie2); transform: translateX(100%); }
    .b.unten { left: 0; right: 0; bottom: 0; max-height: 88vh; border-radius: 26px 26px 0 0; border-top: 1px solid var(--sw-linie2); transform: translateY(100%); }
    :host([offen]) .b.seite { transform: translateX(0); }
    :host([offen]) .b.unten { transform: translateY(var(--zug, 0px)); }
    .griff { width: 40px; height: 5px; border-radius: 3px; background: var(--sw-linie2); margin: 10px auto 2px; flex: none; touch-action: none; cursor: grab; }
    .k { display: flex; align-items: center; gap: 10px; padding: 16px 18px 12px; }
    .k b { flex: 1; font: var(--sw-schrift-abschnitt); }
    .x { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--sw-linie2); background: none; color: var(--sw-text); font-size: 18px; cursor: pointer; }
    .i { flex: 1; overflow: auto; padding: 0 18px 18px; overscroll-behavior: contain; }
    .f:empty { display: none; }
    .b:focus { outline: none; }
  `];p("sw-blatt",ke);var ye=class extends h{constructor(){super(),this.anzahl=0,this.laeuft=!1}render(){let e=this.anzahl;return a`<div class="l" role="region" aria-label="Ungespeicherte Änderungen"><i></i><span>${e===1?"1 Änderung":`${e} Änderungen`}<span class="lang"> nicht gespeichert</span></span>
      <sw-knopf art="leise" klein @click=${()=>w(this,"sw-verwerfen")}>Verwerfen</sw-knopf>
      <sw-knopf art="haupt" klein ?gesperrt=${this.laeuft} @click=${()=>w(this,"sw-speichern")}>${this.laeuft?"Speichert …":"Speichern"}</sw-knopf></div>`}};ye.properties={anzahl:{type:Number,reflect:!0},laeuft:{type:Boolean}},ye.styles=d`
    :host { display: block; }
    :host([anzahl="0"]), :host(:not([anzahl])) { display: none; }
    .l { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); font: var(--sw-schrift-text); font-weight: 600; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--sw-sonne); flex: none; }
    span { flex: 1; }
    .lang { flex: none; }
    @media (max-width: 640px) { .lang { display: none; } }
  `;p("sw-speichern-leiste",ye);var $e=class extends h{constructor(){super();this._t=0;this._text="",this._art="gut",this._rg=null,this._sichtbar=!1}zeige(t,s={}){this._text=t,this._art=s.art||"gut",this._rg=s.rueckgaengig||null,this._sichtbar=!0,clearTimeout(this._t),this._t=window.setTimeout(()=>{this._sichtbar=!1},s.dauer??4e3)}_zurueck(){let t=this._rg;this._sichtbar=!1,clearTimeout(this._t),t?.()}render(){let t=this._art==="schlecht"?"!":this._art==="info"?"i":"✓";return a`<div class="r ${this._sichtbar?"an":""}" role="status" aria-live="polite" ?inert=${!this._sichtbar}>
      <b class="z" style="color:var(--sw-${this._art==="info"?"info":this._art})">${t}</b><span>${this._text}</span>
      ${this._rg?a`<button @click=${this._zurueck}>Rückgängig</button>`:l}</div>`}};$e.properties={_text:{state:!0},_art:{state:!0},_rg:{state:!0},_sichtbar:{state:!0}},$e.styles=[v,d`
    :host { position: fixed; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; z-index: 60; pointer-events: none; }
    @media (min-width: 900px) { :host { justify-content: flex-end; right: 20px; bottom: 20px; } }
    .r { display: flex; align-items: center; gap: 12px; min-width: 240px; max-width: min(92vw, 420px); padding: 10px 12px 10px 14px; border-radius: 14px;
      background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); box-shadow: var(--sw-schatten-ebene2); font: var(--sw-schrift-text); font-weight: 600;
      color: var(--sw-text); transform: translateY(20px); opacity: 0; transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), opacity var(--sw-zeit-normal); pointer-events: auto; }
    .r.an { transform: none; opacity: 1; }
    .z { font-weight: 800; }
    span { flex: 1; }
    button { border: 0; background: none; color: var(--sw-akzent); font: inherit; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  `];p("sw-rueckmeldung",$e);function ct(r,e={},t=null){let s=(t instanceof ShadowRoot?t:null)||t?.closest?.("sw-wurzel")||document.querySelector("sw-wurzel")||document.body,i=s.querySelector(":scope > sw-rueckmeldung");return i||(i=document.createElement("sw-rueckmeldung"),s.append(i)),i.zeige(r,e),i}var Be=class extends h{render(){let e=a`<svg slot="verlauf" height="30" viewBox="0 0 200 30" width="100%" preserveAspectRatio="none"><path d="M0 28 C30 27 50 22 70 16 S110 4 130 6 160 14 200 20" fill="none" stroke="var(--sw-sonne)" stroke-width="2.5"/></svg>`;return a`
      <sw-etikett>Kennzahl – vier Zustände</sw-etikett>
      <div class="g4">
        <div><sw-kennzahl titel="Solar jetzt" symbol="pvRoof" wert="3,2" einheit="kW" art="sonne">${e}</sw-kennzahl><div class="cap">normal</div></div>
        <div><sw-kennzahl titel="Haus" zustand="laedt"></sw-kennzahl><div class="cap">lädt</div></div>
        <div><sw-kennzahl titel="Akku" symbol="battery" zustand="fehler" hinweis="Sensor seit 14 min ohne Wert" aktion="Sensor prüfen"></sw-kennzahl><div class="cap">Fehler</div></div>
        <div><sw-kennzahl titel="E-Auto" symbol="car" zustand="leer" hinweis="Noch kein Auto verbunden." aktion="In 1 Minute einrichten"></sw-kennzahl><div class="cap">leer</div></div>
      </div>
      <sw-etikett>Knöpfe</sw-etikett>
      <div class="r"><sw-knopf art="haupt">Speichern</sw-knopf><sw-knopf>Abbrechen</sw-knopf><sw-knopf art="leise">Mehr</sw-knopf><sw-knopf art="gefahr">Löschen</sw-knopf><sw-knopf gesperrt>Gesperrt</sw-knopf><sw-knopf symbol="tune">Einstellungen</sw-knopf><sw-knopf klein>Erinnern</sw-knopf></div>
      <sw-etikett>Umschalter · Schalter</sw-etikett>
      <div class="r"><sw-umschalter beschriftung="Zeitraum" wert="monat" .optionen=${[{wert:"tag",text:"Tag"},{wert:"woche",text:"Woche"},{wert:"monat",text:"Monat"},{wert:"jahr",text:"Jahr"}]}></sw-umschalter>
        <sw-schalter an beschriftung="An"></sw-schalter><sw-schalter beschriftung="Aus"></sw-schalter><sw-schalter gesperrt beschriftung="Gesperrt"></sw-schalter></div>
      <sw-etikett>Status-Chips</sw-etikett>
      <div class="r"><sw-chip art="gut" punkt>Läuft</sw-chip><sw-chip art="sonne" punkt>Wartet</sw-chip><sw-chip art="schlecht" punkt>Fehler</sw-chip><sw-chip art="info" punkt>Info</sw-chip><sw-chip punkt>Aus</sw-chip><sw-chip art="akzent">Ziel ✓</sw-chip><sw-chip art="warnung">2 Hinweise</sw-chip></div>
      <sw-etikett>Symbole</sw-etikett>
      <div class="r">${["house","pvRoof","battery","grid","car","washer","thermostat","windowOpen","flow","weather","bell","tune"].map(t=>a`<sw-symbol name=${t} groesse="36"></sw-symbol>`)}</div>`}};Be.styles=d`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    sw-etikett { margin: var(--sw-abstand-6) 0 var(--sw-abstand-3); }
    sw-etikett:first-child { margin-top: 0; }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); align-items: center; }
    .cap { font: var(--sw-schrift-klein); color: var(--sw-leiser); margin-top: var(--sw-abstand-2); }
  `;p("sw-bausteine-tafel",Be);var vs=Array.from({length:19},(r,e)=>`${e+1}.`),xs=[4.1,3.2,9.8,5.1,3.6,10.2,7.5,8.1,6.9,7.4,5,8.8,9.3,7.9,6.1,5.4,4.2,6.6,9.8],ks=[1.2,.8,1.6,.9,.7,1.9,1.3,1.8,.9,1.1,1.6,1.2,1.9,1.5,.9,.8,.7,1.3,1.6],ys=[2.1,2.9,3.6,3,2.2,3.9,2.5,3.8,1.9,2.3,1.4,2.6,2.9,2.2,3.1,4.4,3.3,2.1,.4],We=class extends h{render(){return a`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${vs}
            .reihen=${[{name:"Sonne",art:"sonne",werte:xs},{name:"Akku",art:"gut",werte:ks},{name:"Netz",art:"schlecht",werte:ys}]}></sw-diagramm></div>
        <div class="k"><sw-etikett>Haus heute</sw-etikett>
          <sw-diagramm typ="linie" einheit="kW" hoehe="190" titel="Hausverbrauch" .beschriftungen=${["6","8","10","12","14","16","18","20","22"]}
            .reihen=${[{name:"Haus",art:"info",werte:[.4,.9,.7,1.3,.8,.6,1.9,1.2,null]}]}></sw-diagramm></div>
      </div>
      <div class="g3">
        <sw-liste titel="Läuft gerade">
          <sw-zeile symbol="washer" titel="Waschmaschine" unter="läuft · 38 min · 92 % Sonne" oeffnen><sw-chip slot="ende" art="gut" punkt>Läuft</sw-chip></sw-zeile>
          <sw-zeile symbol="dishwasher" titel="Spülmaschine" unter="bereit · beste Zeit 11–14 Uhr"><sw-knopf slot="ende" klein>Erinnern</sw-knopf></sw-zeile>
          <sw-zeile symbol="heatpump" titel="Wärmepumpe" unter="Warmwasser" wert="1,1 kW"></sw-zeile>
        </sw-liste>
        <div class="k"><sw-etikett>Ringe</sw-etikett><div class="r">
          <sw-ring wert="71" text="71" groesse="96" beschriftung="Autarkie 71 %"></sw-ring>
          <sw-ring wert="76" art="gut" symbol="battery" groesse="96" beschriftung="Akku 76 %"></sw-ring>
          <sw-ring wert="38" art="sonne" text="38" groesse="64" beschriftung="Prognose 38 %"></sw-ring></div></div>
        <sw-bereich zustand="leer" symbol="car" titel="Noch kein Auto verbunden" text="Wallbox und Fahrzeug in einer Minute einrichten." aktion="Auto verbinden"></sw-bereich>
      </div>
      <div class="g3">
        <sw-bereich zustand="laedt" titel="Lädt Verlauf …"></sw-bereich>
        <sw-bereich zustand="fehler" titel="Daten nicht erreichbar" text="Home Assistant hat nicht geantwortet." aktion="Nochmal versuchen"></sw-bereich>
        <div></div>
      </div>`}};We.styles=d`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g, .g3 { grid-template-columns: minmax(0, 1fr); } .r { flex-wrap: wrap; gap: var(--sw-abstand-4); } }
  `;p("sw-bausteine-tafel2",We);var $s={muell:"fenster_heizung/mu_get"},pt="sw-n2-abo-",_s=2e5,zs=5e3;function Es(r,e){return r===e?!0:!r||!e?!1:r.state===e.state&&!!r.last_updated&&r.last_updated===e.last_updated}var Ie=class{constructor(){this.beob=new Map;this.abos=new Map;this.zaehler={hass:0,geweckt:0,abo:0}}get hass(){return this._hass}zustand(e){return this._hass?.states?.[e]}setHass(e){let t=this._hass;if(this._hass=e,this.zaehler.hass++,!e)return;if(t?.connection!==e.connection)for(let[i,n]of this.abos)n.hoerer.size&&this.neuVerbinden(i,n);let s=new Set;for(let[i,n]of this.beob)(!t||!Es(t.states?.[i],e.states?.[i]))&&n.forEach(o=>s.add(o));this.zaehler.geweckt+=s.size,s.forEach(i=>{try{i()}catch(n){console.error("[next2] Beobachter",n)}})}beobachte(e,t){let s=[...new Set(e)];for(let i of s){let n=this.beob.get(i);n||this.beob.set(i,n=new Set),n.add(t)}return()=>{for(let i of s){let n=this.beob.get(i);n?.delete(t),n&&!n.size&&this.beob.delete(i)}}}abo(e,t){let s=this.abos.get(e);if(!s){s={stand:{nr:0,laedt:!0,veraltet:!1},hoerer:new Set};let n=this.lies(e);n!==void 0&&(s.stand={wert:n,nr:0,laedt:!0,veraltet:!0}),this.abos.set(e,s)}s.ende&&(clearTimeout(s.ende),s.ende=void 0),s.hoerer.add(t),s.ab||this.verbinden(e,s);let i=s;return()=>{i.hoerer.delete(t),!i.hoerer.size&&!i.ende&&(i.ende=setTimeout(()=>{i.ende=void 0,this.trennen(i)},zs))}}stand(e){return this.abos.get(e)?.stand??{nr:0,laedt:!0,veraltet:!1}}aktiveAbos(){return[...this.abos].filter(([,e])=>!!e.ab).map(([e])=>e)}melde(e){this.zaehler.abo++,e.hoerer.forEach(t=>{try{t()}catch(s){console.error("[next2] Abo",s)}})}setze(e,t,s,i){t.stand={wert:s,nr:i,laedt:!1,veraltet:!1},this.schreib(e,s),this.melde(t)}verbinden(e,t){let s=this._hass?.connection;if(t.con=s,!s?.subscribeMessage){t.ab=Promise.resolve(void 0),this.ersatz(e,t);return}t.ab=s.subscribeMessage(i=>{let n=i;this.setze(e,t,n.daten,n.nr??t.stand.nr+1)},{type:"fenster_heizung/abo",modul:e}).catch(async i=>{i?.code==="unknown_command"||i?.code==="not_supported"?await this.ersatz(e,t):(t.stand={...t.stand,laedt:!1,fehler:i?.message||String(i)},this.melde(t))})}async ersatz(e,t){let s=$s[e];if(!s||!this._hass?.callWS){t.stand={...t.stand,laedt:!1,fehler:"Keine Verbindung"},this.melde(t);return}try{this.setze(e,t,await this._hass.callWS({type:s}),t.stand.nr+1)}catch(i){t.stand={...t.stand,laedt:!1,fehler:i?.message||String(i)},this.melde(t)}}trennen(e){let t=e.ab;e.ab=void 0,t?.then(s=>{try{s?.()}catch{}})}neuVerbinden(e,t){t.con!==this._hass?.connection&&(this.trennen(t),this.verbinden(e,t))}lies(e){try{let t=sessionStorage.getItem(pt+e);return t?JSON.parse(t):void 0}catch{return}}schreib(e,t){try{let s=JSON.stringify(t);s.length<=_s?sessionStorage.setItem(pt+e,s):sessionStorage.removeItem(pt+e)}catch{}}},A=new Ie;var _e=class{constructor(e,t){this.host=e;this.ids=t;e.addController(this)}hostConnected(){this.neu()}hostDisconnected(){this.ab?.(),this.ab=void 0}neu(){this.ab?.(),this.ab=A.beobachte(this.ids(),()=>this.host.requestUpdate())}zustand(e){return A.zustand(e)}wert(e){return A.zustand(e)?.state}},ze=class{constructor(e,t){this.host=e;this.modul=t;e.addController(this)}hostConnected(){this.ab=A.abo(this.modul,()=>this.host.requestUpdate())}hostDisconnected(){this.ab?.(),this.ab=void 0}get stand(){return A.stand(this.modul)}get wert(){return this.stand.wert}};var y={erstesBild:0,alt:0,n2:0,fehler:0,seit:typeof performance<"u"?performance.now():0,gesendet:0},As=15*6e4;function ut(){!y.erstesBild&&typeof performance<"u"&&(y.erstesBild=Math.round(performance.now()))}function Ss(){let r=typeof window<"u"&&window.innerWidth||1e3;return r<600?"handy":r<1100?"tablet":"pc"}function Ft(r=performance.now()){let e=(r-y.seit)/6e4;if(e<1)return null;let t=s=>Math.min(1e4,Math.round(s/e*10)/10);return{type:"fenster_heizung/mess",dev:Ss(),laden:Math.min(6e4,y.erstesBild),neu_alt:t(y.alt),neu_n2:t(y.n2),fehler:Math.min(99,y.fehler)}}async function Ee(r=performance.now()){let e=Ft(r),t=A.hass;if(!e||!t?.callWS)return!1;y.alt=y.n2=y.fehler=0,y.seit=r,y.gesendet++;try{return await t.callWS(e),!0}catch{return!1}}var Vt=!1;function ft(){Vt||typeof window>"u"||(Vt=!0,setInterval(()=>{Ee()},As),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&Ee()}))}function W(r,e,t=""){y.fehler++;let s=e;try{customElements.get("fenster-heizung-panel")?._errInst?._errSend?.({src:"oberflaeche",kind:String(s?.name||"Fehler").slice(0,60),where:`next2 · ${r}${t?" · "+t:""}`.slice(0,120),msg:String(s?.message||e||"").slice(0,600)})}catch{}console.error(`[next2] ${r}`,e)}var B=class extends h{constructor(){super(...arguments);this.modul="";this.kaputt=!1}render(){if(this.kaputt)return l;try{return this.zeichne()}catch(t){this.kaputt=!0;let s={modul:this.modul||this.localName,fehler:t,wo:this.localName,neu:()=>this.neuStarten()};return queueMicrotask(()=>{let i=new CustomEvent("sw-fehler",{detail:s,bubbles:!0,composed:!0,cancelable:!0});this.dispatchEvent(i)&&W(s.modul,t,s.wo)}),l}}updated(t){super.updated(t),y.n2++}neuStarten(){this.kaputt=!1,this.requestUpdate()}};var Gt="binary_sensor.strom_waerme_muell_rausstellen";function Ms(r){return r==null?"–":r===0?"heute":r===1?"morgen":`in ${r} Tagen`}var qe=class extends B{constructor(){super(...arguments);this.modul="mu";this.aufbauten=0;this.abo=new ze(this,"muell");this.ent=new _e(this,()=>[Gt])}updated(t){super.updated(t),this.aufbauten++}zeichne(){let t=this.abo.stand,s=(t.wert?.bins||[]).filter(f=>f.days!=null&&f.state!=="skip").sort((f,g)=>(f.days??99)-(g.days??99))[0],i=t.fehler&&!t.wert?"fehler":t.laedt&&!t.wert?"laedt":t.wert&&t.wert.on===!1?"leer":"normal",n=this.ent.zustand(Gt),o=n?.state==="on",c=n?.attributes?.arten||[];return a`
      <sw-kennzahl titel="Nächste Abholung" symbol="bin" art="modul-mu" zustand=${i}
        wert=${s?s.name:""} unter=${s?Ms(s.days)+(t.veraltet?" · wird aktualisiert":""):""}
        hinweis=${i==="fehler"?t.fehler||"":"Müllabfuhr ist ausgeschaltet"} aktion=${i==="leer"?"Einrichten":"Erneut versuchen"}></sw-kennzahl>
      <sw-kennzahl titel="Tonne rausstellen" symbol="bin" art=${o?"warnung":"gut"} zustand=${n?"normal":"laedt"}
        wert=${o?"Ja":"Nein"} unter=${o?c.join(", "):"heute nichts"}></sw-kennzahl>
    `}};qe.styles=d`
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--sw-abstand-3); }
  `;p("sw-test-muell",qe);var F=class F extends h{constructor(){super(),this.ohneRahmen=!1,this.breit=!1}connectedCallback(){super.connectedCallback();let e=t=>{let s=t>=F.BREIT;s!==this.breit&&(this.breit=s,this.toggleAttribute("breit",s),this.dispatchEvent(new CustomEvent("sw-breite",{detail:{breit:s},bubbles:!0,composed:!0})))};typeof ResizeObserver<"u"&&(this.ro=new ResizeObserver(t=>e(t[0].contentRect.width)),this.ro.observe(this)),e(this.getBoundingClientRect().width)}disconnectedCallback(){super.disconnectedCallback(),this.ro?.disconnect()}render(){return a`<div class="leiste"><slot name="leiste"></slot></div><div class="kopf"><slot name="kopf"></slot></div><div class="inhalt"><slot></slot></div>`}};F.properties={ohneRahmen:{type:Boolean,attribute:"ohne-rahmen",reflect:!0},breit:{type:Boolean,reflect:!0}},F.BREIT=1e3,F.styles=d`
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto 1fr; grid-template-areas: "leiste kopf" "leiste inhalt"; min-height: 100%; }
    .leiste { grid-area: leiste; min-width: 0; }
    .kopf { grid-area: kopf; min-width: 0; }
    .inhalt { grid-area: inhalt; min-width: 0; display: block; }
    :host([ohne-rahmen]) .leiste, :host([ohne-rahmen]) .kopf, :host(:not([breit])) .leiste, :host(:not([breit])) .kopf { display: none; }
  `;var je=F;p("sw-huelle",je);var Zt="sw_n2_leiste_klein",G=class extends h{constructor(){super();let e=!1;try{e=localStorage.getItem(Zt)==="1"}catch{}this.klein=e}geh(e,t=""){w(this,"sw-navigiere",{act:e,k:t,seite:e!=="n2info"})}umschalten(){this.klein=!this.klein;try{localStorage.setItem(Zt,this.klein?"1":"0")}catch{}}eintrag(e,t,s=e.id){return a`<button class="e ${e.aktiv?"on":""}" style="--c:${e.farbe}" @click=${()=>this.geh(t,s)}
      title=${e.name} aria-label=${e.name+(e.punkt?" – neue Meldung":"")} aria-current=${e.aktiv?"page":"false"}>
      <span class="s" aria-hidden="true">${_(e.symbol)}</span><span class="t">${e.kurz}</span>${e.punkt?a`<em style="background:${e.punkt}"></em>`:l}</button>`}render(){let e=this.daten;return e?a`<nav aria-label="Seiten">
      <button class="logo" @click=${()=>this.geh("n2info")} title=${"Strom & Wärme · "+e.version} aria-label="Info zu Strom &amp; Wärme"><img src=${e.logo} alt="" draggable="false"><i>N</i></button>
      ${e.heute?this.eintrag(e.heute,"mdgo","st"):l}
      <div class="trenn"></div>
      ${e.favoriten.length?a`<div class="tag">FAVORITEN</div>`:l}
      ${e.favoriten.map(t=>this.eintrag(t,"mdgo"))}
      ${e.aktuell?a`<div class="trenn"></div>${this.eintrag(e.aktuell,"mdgo")}`:l}
      ${this.eintrag({id:"alle",name:`Alle ${e.alle.anzahl} Module`,kurz:`Alle ${e.alle.anzahl}`,farbe:"var(--sw-akzent)",symbol:e.alle.symbol,aktiv:e.alle.offen},"mdrall")}
      <div class="luft"></div>
      ${e.unten.map(t=>this.eintrag(t,t.id))}
      <button class="zu" @click=${()=>this.umschalten()} aria-label=${this.klein?"Leiste ausklappen":"Leiste einklappen"} title=${this.klein?"Ausklappen":"Einklappen"}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </nav>`:l}};G.properties={daten:{attribute:!1},klein:{type:Boolean,reflect:!0}},G.styles=[v,d`
    :host { display: block; position: sticky; top: 0; height: 100vh; height: 100dvh; box-sizing: border-box; width: 88px;
      background: var(--sw-flaeche1); border-right: 1px solid var(--sw-linie); transition: width var(--sw-zeit-normal) ease; }
    :host([klein]) { width: 64px; }
    nav { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 0 10px; box-sizing: border-box; overflow-y: auto; scrollbar-width: none; }
    nav::-webkit-scrollbar { display: none; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .logo { position: relative; width: 48px; height: 48px; border-radius: 14px; margin-bottom: 8px; flex: none; }
    .logo img { width: 100%; height: 100%; border-radius: 14px; display: block; }
    .logo i { position: absolute; right: -4px; bottom: -4px; width: 18px; height: 18px; border-radius: 50%; background: var(--sw-info); color: #fff;
      border: 2px solid var(--sw-flaeche1); font: 800 10px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; box-sizing: content-box; }
    :host([klein]) .logo { width: 40px; height: 40px; border-radius: 12px; }
    .e { position: relative; width: 70px; min-height: 56px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 3px; padding: 5px 2px; color: var(--sw-leise); font: 600 10.5px/1.15 var(--sw-schrift-familie); text-align: center; flex: none;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    .e:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .e.on { background: color-mix(in srgb, var(--c, var(--sw-akzent)) 16%, transparent); color: var(--sw-text); }
    .e.on::before { content: ""; position: absolute; left: -9px; top: 12px; bottom: 12px; width: 4px; border-radius: 0 4px 4px 0; background: var(--c, var(--sw-akzent)); }
    .e .s { width: 30px; height: 30px; display: grid; place-items: center; }
    .e .s svg { width: 30px; height: 30px; }
    .e span.t { max-width: 68px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: none; }
    .e em { position: absolute; top: 6px; right: 14px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--sw-flaeche1); font-style: normal; }
    :host([klein]) .e { width: 50px; min-height: 46px; }
    :host([klein]) .e span.t { display: none; }
    :host([klein]) .e em { right: 6px; }
    :host([klein]) .e.on::before { left: -7px; }
    .trenn { width: 40px; height: 1px; background: var(--sw-linie2); margin: 6px 0; flex: none; }
    .tag { font: 700 8.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leiser); margin: 4px 0 2px; flex: none; }
    :host([klein]) .tag { display: none; }
    .luft { flex: 1; min-height: 12px; }
    .zu { width: 36px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--sw-leiser); flex: none; margin-top: 4px; }
    .zu:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .zu svg { transition: transform var(--sw-zeit-normal); }
    :host([klein]) .zu svg { transform: rotate(180deg); }
  `];p("sw-seitenleiste",G);var Xt=[["lebendig","Lebendig","Alles an: Advent und Schmuck überall, Neuigkeiten und erste Fragen als Fenster, Sponsor-Hinweise."],["ruhig","Ruhig","Neues sammelt sich in der Glocke, Schmuck nur auf der Startseite, Bewegung dezent, erste Fragen nach drei Tagen."],["wichtig","Nur Wichtiges","Nur Warnungen und Alarme. Keine Hinweise, keine Neuigkeiten, keine Bewegung."]],Z=class extends h{constructor(){super(),this.offen="",this.reiter=""}connectedCallback(){super.connectedCallback(),this._zu=e=>{this.offen&&!e.composedPath().includes(this)&&(this.offen="")},this._esc=e=>{e.key==="Escape"&&this.offen&&(this.offen="")},document.addEventListener("pointerdown",this._zu,!0),document.addEventListener("keydown",this._esc)}disconnectedCallback(){super.disconnectedCallback(),this._zu&&document.removeEventListener("pointerdown",this._zu,!0),this._esc&&document.removeEventListener("keydown",this._esc)}zentrale(e,t){let s=[["wichtig","Wichtig",e.wichtig.length],["hinweise","Hinweise",e.hinweise.length],["neu","Neuigkeiten",e.neu.length],["verlauf","Verlauf",0]],i=c=>a`<div class="zr"><i style="background:${c.farbe}"></i>
      <button class="tx" @click=${()=>this.geh(c.act,c.k,c.act==="mdgo")}><b>${c.quelle}</b><span>${c.text}</span></button>
      ${c.knopf?a`<button class="kn" @click=${()=>this.geh(c.act,c.k)}>${c.knopf}</button>`:l}</div>`,n={wichtig:"Nichts Dringendes.",hinweise:"Keine Hinweise – alles in Ordnung.",neu:"Nichts Neues.",verlauf:"Noch nichts gemeldet."},o=t==="verlauf"?e.verlauf.map(c=>a`<div class="zr ${c.offen?"":"erl"}"><i style="background:${c.farbe}"></i><div class="tx"><b>${c.quelle}${c.offen?"":" · erledigt"}</b><span>${c.text}</span></div><time>${c.zeit}</time></div>`):(t==="wichtig"?e.wichtig:t==="hinweise"?e.hinweise:e.neu).map(i);return a`<div class="pop z" role="dialog" aria-label="Mitteilungen">
      <div class="rt" role="tablist">${s.map(([c,f,g])=>a`<button role="tab" class="${c===t?"on":""} ${c==="wichtig"&&g?"w":""}" aria-selected=${c===t} @click=${()=>{this.reiter=c}}>${f}${g?a`<i>${g}</i>`:l}</button>`)}</div>
      ${o.length?o:a`<div class="leer">${n[t]}</div>`}
      ${t==="hinweise"&&e.hinweise.length?a`<button class="lnk" @click=${()=>this.geh("mdgo","st",!0)}>Alle Hinweise auf der Startseite ›</button>`:l}</div>`}zeigeInfo(){this.offen="profil"}geh(e,t="",s=!1){this.offen="",w(this,"sw-navigiere",{act:e,k:t,seite:s})}render(){let e=this.daten;if(!e)return l;let t=e.zentrale,s=t.wichtig.length+t.hinweise.length+t.neu.length,i=t.wichtig.length,n=this.reiter||(t.wichtig.length?"wichtig":t.hinweise.length?"hinweise":t.neu.length?"neu":"verlauf");return a`<header>
      <div class="t">${e.symbol?a`<span class="s" aria-hidden="true">${_(e.symbol)}</span>`:l}<div><b>${e.titel}</b>${e.unter?a`<small>${e.unter}</small>`:l}</div></div>
      <button class="such" @click=${()=>this.geh("n2suche","",!0)} aria-label="Suchen (Strg+K)">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        Suchen oder Befehl …<kbd>Strg K</kbd></button>
      <div class="r">
        ${e.aktionen.map(o=>a`<button class="akt ${o.haupt?"haupt":""}" @click=${()=>this.geh(o.act,o.k||"")}>${o.text}</button>`)}
        ${e.chip?a`<button class="chip" @click=${()=>this.geh(e.chip.act,e.chip.k)} title="Jetzt neu laden">↻ ${e.chip.text}</button>`:l}
        ${e.wetter?a`<button class="wx" @click=${()=>this.geh(e.wetter.act,e.wetter.k,!0)} aria-label=${"Wetter: "+e.wetter.text}>${_(e.wetter.symbol)}${e.wetter.text}</button>`:l}
        <button class="ib ${this.offen==="glocke"?"auf":""}" @click=${()=>{this.offen=this.offen==="glocke"?"":"glocke",this.reiter=""}} aria-label=${"Meldungen"+(s?": "+s:"")} aria-expanded=${this.offen==="glocke"} style=${i?"--sw-warnung: var(--sw-schlecht)":""}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${s?a`<em>${s}</em>`:l}</button>
        <button class="av ${this.offen==="profil"?"auf":""}" @click=${()=>{this.offen=this.offen==="profil"?"":"profil"}} aria-label="Profil und Info" aria-expanded=${this.offen==="profil"}>${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</button>
      </div>
      ${this.offen==="glocke"?this.zentrale(t,n):l}
      ${this.offen==="profil"?a`<div class="pop" role="dialog" aria-label="Profil und Info">
        <div class="wer"><span class="av" aria-hidden="true">${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</span>${e.profil.name}</div>
        ${e.profil.menue.map(o=>a`<button class="mz" @click=${()=>this.geh(o.act,o.k||"")}><span class="s" aria-hidden="true">${_(o.symbol||"")}</span>${o.text}</button>`)}
        <div class="ru"><h5>RUHIGER MODUS</h5><div class="w" role="radiogroup" aria-label="Ruhiger Modus">${Xt.map(([o,c])=>a`<button role="radio" aria-checked=${e.ruhe===o} class=${e.ruhe===o?"on":""} @click=${()=>w(this,"sw-navigiere",{act:"n2ruhe",k:o})}>${c}</button>`)}</div>
          <p>${Xt.find(o=>o[0]===e.ruhe)?.[2]||""}</p></div>
        <div class="info">${e.profil.info.map(([o,c])=>a`<span>${o}</span><b>${c}</b>`)}</div>
        <button class="lnk" @click=${()=>this.geh("mver")}>Änderungen ansehen ›</button></div>`:l}
    </header>`}};Z.properties={daten:{attribute:!1},offen:{state:!0},reiter:{state:!0}},Z.styles=[v,d`
    :host { display: block; position: sticky; top: 0; z-index: 5; }
    header { height: 64px; box-sizing: border-box; display: flex; align-items: center; gap: 14px; padding: 0 22px;
      background: color-mix(in srgb, var(--sw-grund) 88%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--sw-linie); color: var(--sw-text); font-family: var(--sw-schrift-familie); }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .t { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 0 1 auto; }
    .t .s { width: 34px; height: 34px; display: grid; place-items: center; flex: none; }
    .t .s svg { width: 34px; height: 34px; }
    .t div { min-width: 0; }
    .t b { display: block; font: 700 17px/1.2 var(--sw-schrift-familie); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .t small { display: block; font: 500 12.5px/1.3 var(--sw-schrift-familie); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .such { flex: 0 1 380px; margin: 0 auto; height: 38px; border-radius: 12px; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2);
      display: flex; align-items: center; gap: 9px; padding: 0 12px; color: var(--sw-leise); font: 500 13.5px var(--sw-schrift-familie); min-width: 160px; }
    .such:hover { border-color: var(--sw-akzent); color: var(--sw-text); }
    .such kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); border: 1px solid var(--sw-linie2); border-radius: 6px; padding: 1px 6px; color: var(--sw-leiser); }
    .r { display: flex; align-items: center; gap: 8px; flex: none; }
    .akt { height: 36px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--sw-linie2); font: 600 13px var(--sw-schrift-familie); display: flex; align-items: center; }
    .akt:hover { background: var(--sw-flaeche2); }
    .akt.haupt { background: var(--sw-akzent); border-color: var(--sw-akzent); color: var(--sw-auf-akzent); }
    .wx { height: 36px; padding: 0 12px 0 6px; border-radius: 999px; border: 1px solid var(--sw-linie2); display: flex; align-items: center; gap: 6px; font: 600 13px var(--sw-schrift-familie); }
    .wx svg { width: 24px; height: 24px; }
    .wx:hover, .ib:hover { background: var(--sw-flaeche2); }
    .ib { position: relative; width: 38px; height: 38px; border-radius: 12px; border: 1px solid var(--sw-linie2); display: grid; place-items: center; }
    .ib.auf { background: var(--sw-flaeche2); }
    .ib em { position: absolute; top: -6px; right: -6px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: 9px; background: var(--sw-warnung);
      color: #1a1200; font: 800 10.5px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; }
    .av { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #6366f1, var(--sw-akzent)); display: grid; place-items: center;
      font: 700 14px var(--sw-schrift-familie); color: #fff; }
    .av.auf { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
    .pop { position: absolute; top: 58px; right: 18px; width: 340px; max-height: min(70vh, 520px); overflow: auto; z-index: 20; box-sizing: border-box;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-karte); box-shadow: var(--sw-schatten-hoch, 0 12px 32px rgba(0,0,0,.35));
      padding: 10px; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .pop h4 { margin: 4px 6px 8px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); }
    .hw { display: flex; gap: 10px; width: 100%; padding: 9px 8px; border-radius: 10px; align-items: flex-start; }
    .hw:hover, .mz:hover { background: var(--sw-flaeche2); }
    .hw i { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: none; }
    .hw b { display: block; font: 700 10px/1.2 var(--sw-schrift-familie); letter-spacing: .08em; color: var(--sw-leise); text-transform: uppercase; }
    .hw span { font: 500 13px/1.35 var(--sw-schrift-familie); }
    .pop.z { width: 400px; }
    .rt { display: flex; gap: 2px; padding: 3px; margin: 2px 2px 8px; border-radius: 11px; background: var(--sw-flaeche2); }
    .rt button { flex: 1; text-align: center; padding: 6px 4px; border-radius: 8px; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); white-space: nowrap; }
    .rt button.on { background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
    .rt i { font-style: normal; margin-left: 4px; padding: 0 6px; border-radius: 9px; background: var(--sw-linie2); font: 700 10.5px/16px var(--sw-schrift-familie); }
    .rt button.w i { background: var(--sw-schlecht); color: #fff; }
    .zr { display: flex; gap: 10px; align-items: flex-start; padding: 9px 8px; border-radius: 10px; }
    .zr:hover { background: var(--sw-flaeche2); }
    .zr > i { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: none; }
    .zr .tx { flex: 1; min-width: 0; text-align: left; }
    .zr .tx b { display: block; font: 700 10px/1.2 var(--sw-schrift-familie); letter-spacing: .08em; color: var(--sw-leise); text-transform: uppercase; }
    .zr .tx span { font: 500 13px/1.35 var(--sw-schrift-familie); }
    .zr .kn { flex: none; padding: 5px 10px; border-radius: 8px; background: var(--sw-akzent); color: var(--sw-auf-akzent); font: 700 12px var(--sw-schrift-familie); align-self: center; }
    .zr time { flex: none; font: 600 11px var(--sw-schrift-familie); color: var(--sw-leiser); }
    .zr.erl { opacity: .6; }
    .zr.erl .tx span { text-decoration: line-through; text-decoration-color: var(--sw-leiser); }
    .leer { padding: 14px 8px; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .lnk { display: block; padding: 8px; color: var(--sw-akzent); font: 600 12.5px var(--sw-schrift-familie); }
    .wer { display: flex; align-items: center; gap: 10px; padding: 6px 6px 10px; border-bottom: 1px solid var(--sw-linie); margin-bottom: 6px; font: 700 14px var(--sw-schrift-familie); }
    .mz { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 8px; border-radius: 10px; font: 600 13.5px var(--sw-schrift-familie); }
    .mz .s { width: 22px; height: 22px; display: grid; place-items: center; }
    .mz .s svg { width: 22px; height: 22px; }
    .chip { height: 32px; padding: 0 12px; border-radius: 999px; display: flex; align-items: center; gap: 6px; font: 600 12.5px var(--sw-schrift-familie);
      color: var(--sw-info); background: color-mix(in srgb, var(--sw-info) 14%, transparent); border: 1px solid color-mix(in srgb, var(--sw-info) 40%, transparent); white-space: nowrap; }
    .ru { margin: 6px 0 2px; padding: 8px 6px 4px; border-top: 1px solid var(--sw-linie); }
    .ru h5 { margin: 0 2px 6px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); }
    .ru .w { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 3px; border-radius: 11px; background: var(--sw-flaeche2); }
    .ru .w button { text-align: center; padding: 7px 4px; border-radius: 8px; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); }
    .ru .w button.on { background: var(--sw-flaeche1); color: var(--sw-text); box-shadow: 0 1px 2px rgba(0,0,0,.2); }
    .ru p { margin: 6px 2px 0; font: 500 12px/1.4 var(--sw-schrift-familie); color: var(--sw-leise); }
    .info { margin-top: 6px; padding: 8px; border-top: 1px solid var(--sw-linie); display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font: 500 12.5px var(--sw-schrift-familie); }
    .info span { color: var(--sw-leise); }
    .info b { text-align: right; font-weight: 600; }
  `];p("sw-kopf",Z);var X=class extends h{constructor(){super();this.vorher=null;this._taste=t=>{if((t.ctrlKey||t.metaKey)&&!t.altKey&&t.key.toLowerCase()==="k"){let s=this.getRootNode().host;if(s&&s.offsetParent===null&&getComputedStyle(s).position!=="fixed")return;t.preventDefault(),this.offen?this.zu():this.auf()}};this.offen=!1,this.q="",this.wahl=0}connectedCallback(){super.connectedCallback(),document.addEventListener("keydown",this._taste)}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("keydown",this._taste)}auf(t=""){this.vorher=this.getRootNode().activeElement||document.activeElement,this.q=t,this.wahl=0,this.offen=!0,this.updateComplete.then(()=>this.renderRoot.querySelector("input")?.focus())}zu(){this.offen=!1;try{this.vorher?.focus?.()}catch{}}flach(t){return t.flatMap(s=>s.treffer)}geh(t){this.zu(),w(this,"sw-navigiere",{act:t.act,k:t.k||"",seite:!!t.seite})}taste(t,s){t.key==="Escape"?(t.preventDefault(),this.zu()):t.key==="ArrowDown"?(t.preventDefault(),this.wahl=Math.min(s.length-1,this.wahl+1),this.sichtbar()):t.key==="ArrowUp"?(t.preventDefault(),this.wahl=Math.max(0,this.wahl-1),this.sichtbar()):t.key==="Enter"&&s[this.wahl]&&(t.preventDefault(),this.geh(s[this.wahl]))}sichtbar(){this.updateComplete.then(()=>this.renderRoot.querySelector(".t.w")?.scrollIntoView({block:"nearest"}))}render(){if(!this.offen)return l;let t=[];try{t=(this.quelle?.(this.q.trim())||[]).filter(n=>n.treffer.length)}catch(n){console.error("[next2] Suche",n)}let s=this.flach(t),i=0;return a`<div class="hg" @click=${()=>this.zu()}></div>
      <div class="f" role="dialog" aria-modal="true" aria-label="Suche">
        <div class="k"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input type="text" .value=${this.q} placeholder="Suchen oder Befehl … z. B. „Auto bis 7 Uhr laden“" aria-label="Suchen" autocomplete="off" enterkeyhint="search"
            role="combobox" aria-expanded="true" aria-controls="ergebnis" aria-activedescendant=${s.length?`t${this.wahl}`:""}
            @input=${n=>{this.q=n.target.value,this.wahl=0}} @keydown=${n=>this.taste(n,s)}>
          <button @click=${()=>this.zu()}>Esc</button></div>
        <div class="l" id="ergebnis" role="listbox">
          ${t.length?t.map(n=>a`<h5>${n.titel}</h5>${n.treffer.map(o=>{let c=i++;return a`<button class="t ${c===this.wahl?"w":""}" id=${"t"+c} role="option" aria-selected=${c===this.wahl}
              @click=${()=>this.geh(o)} @mousemove=${()=>{this.wahl!==c&&(this.wahl=c)}}>
              <span class="s" aria-hidden="true">${o.symbol?_(o.symbol):l}</span><span class="x"><b>${o.text}</b>${o.unter?a`<small>${o.unter}</small>`:l}</span><kbd>↵</kbd></button>`})}`):a`<div class="leer">Nichts gefunden für „${this.q}“.<br>Versuch es mit einem anderen Wort, zum Beispiel Preis, Batterie, Wetter oder Sommer.</div>`}
        </div>
        <div class="fuss"><span>↑ ↓ auswählen</span><span>↵ öffnen</span><span>Esc schließen</span></div>
      </div>`}};X.properties={offen:{type:Boolean,reflect:!0},q:{state:!0},wahl:{state:!0}},X.styles=[v,d`
    :host { display: none; }
    :host([offen]) { display: block; position: fixed; inset: 0; z-index: 50; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .f { position: absolute; left: 50%; top: 10vh; transform: translateX(-50%); width: min(640px, calc(100vw - 32px)); max-height: 72vh; display: flex; flex-direction: column;
      background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: 18px; box-shadow: 0 24px 60px rgba(0,0,0,.45); overflow: hidden; }
    @media (max-width: 640px) { .f { inset: 0; left: 0; top: 0; transform: none; width: 100%; max-height: none; height: 100%; border-radius: 0; border: 0; } }
    .k { display: flex; align-items: center; gap: 10px; padding: 0 14px; height: 56px; border-bottom: 1px solid var(--sw-linie); flex: none; }
    .k input { all: unset; flex: 1; font: 500 16px var(--sw-schrift-familie); color: var(--sw-text); }
    .k input::placeholder { color: var(--sw-leiser); }
    .k button { all: unset; cursor: pointer; font: 600 12px var(--sw-schrift-familie); color: var(--sw-leise); border: 1px solid var(--sw-linie2); border-radius: 7px; padding: 3px 8px; }
    .l { overflow-y: auto; padding: 6px 8px 10px; }
    h5 { margin: 10px 8px 4px; font: 700 10.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leise); text-transform: uppercase; }
    .t { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 10px; border-radius: 10px; }
    .t.w { background: color-mix(in srgb, var(--sw-akzent) 14%, transparent); }
    .t .s { width: 28px; height: 28px; display: grid; place-items: center; flex: none; color: var(--sw-leise); }
    .t .s svg { width: 26px; height: 26px; }
    .t b { display: block; font: 600 14px/1.3 var(--sw-schrift-familie); }
    .t small { display: block; font: 500 12px/1.35 var(--sw-schrift-familie); color: var(--sw-leise); }
    .t .x { min-width: 0; }
    .t kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); color: var(--sw-leiser); visibility: hidden; }
    .t.w kbd { visibility: visible; }
    .leer { padding: 22px 12px; text-align: center; color: var(--sw-leise); font: 500 13.5px/1.5 var(--sw-schrift-familie); }
    .fuss { flex: none; display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--sw-linie); font: 500 11.5px var(--sw-schrift-familie); color: var(--sw-leiser); }
    @media (max-width: 640px) { .fuss { display: none; } }
  `];p("sw-suche",X);var Cs=["einstellungen","labs","lounge","store","ort"],Rs=/^[a-z][a-z0-9_]{0,31}$/;function Ae(r){let e=String(r||"").split(/[?#]/)[0].split("/").filter(Boolean);return e.length?e[0]==="m"&&e[1]&&Rs.test(e[1])?{art:"modul",id:e[1]}:Cs.includes(e[0])&&e.length===1?{art:e[0]}:null:null}function Jt(r){return r.art==="modul"?`/m/${r.id}`:`/${r.art}`}function Yt(r,e){return!!r&&!!e&&r.art===e.art&&(r.art!=="modul"||r.id===e.id)}var Ke=class{constructor(){this.aktuell=null;this.wechsel=0}ausRoute(e){let t=Ae(e?.path);return!t||Yt(t,this.aktuell)?null:(this.aktuell=t,t)}melde(e,t,s=!1){let i=(e||"").replace(/\/$/,"")+Jt(t);if(this.aktuell=t,!(typeof location>"u"||location.pathname===i||!e)){s=s||!Ae(location.pathname.slice(e.length));try{s?history.replaceState(history.state,"",i):history.pushState(null,"",i),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:s}})),this.wechsel++}catch{}}}},mt=new Ke;function N(r){return String(r||"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss").replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u").replace(/\s+/g," ").trim()}var I=r=>String(r).padStart(2,"0");function gt(r){let e=N(r),t=/\bhalb (\d{1,2})\b/.exec(e);if(t){let s=(+t[1]+23)%24;return`${I(s)}:30`}return t=/\bviertel nach (\d{1,2})\b/.exec(e),t&&+t[1]<24?`${I(+t[1])}:15`:(t=/\bviertel vor (\d{1,2})\b/.exec(e),t&&+t[1]<25?`${I((+t[1]+23)%24)}:45`:(t=/\b(\d{1,2})[:.](\d{2})\b/.exec(e),t&&+t[1]<24&&+t[2]<60?`${I(+t[1])}:${t[2]}`:(t=/\b(\d{1,2}) ?uhr(?: (\d{1,2}))?\b/.exec(e),t&&+t[1]<24&&(!t[2]||+t[2]<60)?`${I(+t[1])}:${I(+(t[2]||0))}`:(t=/\b(\d{1,2})h\b/.exec(e),t&&+t[1]<24?`${I(+t[1])}:00`:null))))}function bt(r){let e=N(r),t=/\b(\d{1,3}) ?(?:%|prozent)/.exec(e)||/\bauf (\d{1,3})\b(?! ?uhr)(?!:)/.exec(e);if(!t)return null;let s=+t[1];return s>=10&&s<=100?s:null}function wt(r){let e=N(r),t=/\b(\d+)\b/.exec(e);if(t)return+t[1];let s=["null","eins","zwei","drei","vier","funf","sechs","sieben","acht","neun","zehn","elf","zwolf"],i=e.split(" ").find(n=>s.includes(n)||n==="eine"||n==="einen"||n==="ein");return i?i.startsWith("ein")?1:s.indexOf(i):null}function vt(r,...e){let t=N(r).split(" ");return e.every(s=>s.some(i=>{let n=N(i);return n.includes(" ")?N(r).includes(n):t.some(o=>o.startsWith(n))}))}var J=class extends h{constructor(){super(),this.offen=!1,this.laeuft=!1}render(){let e=this.daten;return e?a`<sw-blatt ?offen=${this.offen} titel=${e.titel} @sw-schliessen=${()=>{this.offen=!1,w(this,"sw-schliessen")}}>
      ${e.symbol?a`<span slot="symbol" class="s">${_(e.symbol)}</span>`:l}
      ${e.laedt?a`<div class="laedt">Wird gerechnet …</div>`:a`<div class="z">${e.zeilen.map(([t,s])=>a`<span>${t}</span><b>${s}</b>`)}</div>`}
      ${e.fehler?a`<p class="h f">${e.fehler}</p>`:e.hinweis?a`<p class="h">${e.hinweis}</p>`:l}
      <div slot="fuss" class="fuss">
        <sw-knopf art="leise" @click=${()=>{this.offen=!1,w(this,"sw-schliessen")}}>Abbrechen</sw-knopf>
        <sw-knopf art="haupt" ?gesperrt=${!!(e.laedt||e.gesperrt||this.laeuft)} @click=${()=>{!e.laedt&&!e.gesperrt&&!this.laeuft&&w(this,"sw-ausfuehren")}}>${this.laeuft?"Läuft …":e.knopf}</sw-knopf>
      </div>
    </sw-blatt>`:l}};J.properties={daten:{attribute:!1},offen:{type:Boolean,reflect:!0},laeuft:{type:Boolean}},J.styles=d`
    .z { display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; padding: 4px 2px 8px; font: 500 14px/1.35 var(--sw-schrift-familie); color: var(--sw-text); }
    .z span { color: var(--sw-leise); }
    .z b { text-align: right; font-weight: 650; }
    .h { margin: 6px 0 0; padding: 10px 12px; border-radius: 12px; background: var(--sw-flaeche2); font: 500 13px/1.45 var(--sw-schrift-familie); color: var(--sw-leise); }
    .f { color: var(--sw-schlecht); background: color-mix(in srgb, var(--sw-schlecht) 10%, transparent); }
    .laedt { padding: 18px 0; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .fuss { display: flex; gap: 10px; justify-content: flex-end; width: 100%; }
    .s { display: inline-grid; place-items: center; width: 28px; height: 28px; }
    .s svg { width: 28px; height: 28px; }
  `;p("sw-befehl",J);var Y=class extends h{constructor(){super(),this.name="",this.fehler=[],this.addEventListener("sw-fehler",e=>{let t=e;t.preventDefault(),t.stopPropagation(),W(t.detail.modul,t.detail.fehler,t.detail.wo);let s=t.detail.fehler;this.fehler=[...this.fehler,{...t.detail,text:String(s?.message||s||"")}]})}neuLaden(){let e=this.fehler;this.fehler=[],e.forEach(t=>{try{t.neu()}catch(s){W(t.modul,s,"neu laden")}})}render(){if(!this.fehler.length)return a`<slot></slot>`;let e=this.fehler[0].text;return a`<div hidden><slot></slot></div>
      <sw-bereich zustand="fehler" symbol="wrench" titel=${`${this.name||"Dieser Bereich"} hat gerade ein Problem`}
        text="Der Rest läuft weiter. Der Fehler steht im Fehlerprotokoll." aktion="Neu laden" @sw-aktion=${()=>this.neuLaden()}></sw-bereich>
      ${e?a`<small>${e.slice(0,160)}</small>`:l}`}};Y.properties={name:{type:String},fehler:{state:!0}},Y.styles=d`
    :host { display: block; }
    small { display: block; margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); text-align: center; overflow-wrap: anywhere; }
  `;p("sw-fehlergrenze",Y);var Ls={stufe:"N2.7",befehle:{uhrzeit:gt,prozent:bt,zahl:wt,enthaelt:vt,norm:N},huelle:{router:mt,seiteAusPfad:Ae},tokensCss:Pe,tokenNamen:Bt,rueckmeldung:ct,daten:A,SwModul:B,fehlerMelden:W,messung:y,bildFertig:ut,messSenden:Ee};globalThis.swNext2=Ls;ft();})();
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/lit-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directive.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directives/unsafe-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
