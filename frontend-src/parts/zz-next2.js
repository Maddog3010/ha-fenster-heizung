/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */
"use strict";(()=>{var ft=globalThis,mt=ft.ShadowRoot&&(ft.ShadyCSS===void 0||ft.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Ct=Symbol(),Jt=new WeakMap,B=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==Ct)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(mt&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Jt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Jt.set(e,t))}return t}toString(){return this.cssText}},gt=i=>new B(typeof i=="string"?i:i+"",void 0,Ct),d=(i,...t)=>{let e=i.length===1?i[0]:t.reduce((s,r,n)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+i[n+1],i[0]);return new B(e,i,Ct)},Qt=(i,t)=>{if(mt)i.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),r=ft.litNonce;r!==void 0&&s.setAttribute("nonce",r),s.textContent=e.cssText,i.appendChild(s)}},Tt=mt?i=>i:i=>i instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return gt(e)})(i):i;var{is:Me,defineProperty:Ce,getOwnPropertyDescriptor:Te,getOwnPropertyNames:Re,getOwnPropertySymbols:Ne,getPrototypeOf:Le}=Object,bt=globalThis,te=bt.trustedTypes,He=te?te.emptyScript:"",Pe=bt.reactiveElementPolyfillSupport,I=(i,t)=>i,Rt={toAttribute(i,t){switch(t){case Boolean:i=i?He:null;break;case Object:case Array:i=i==null?i:JSON.stringify(i)}return i},fromAttribute(i,t){let e=i;switch(t){case Boolean:e=i!==null;break;case Number:e=i===null?null:Number(i);break;case Object:case Array:try{e=JSON.parse(i)}catch{e=null}}return e}},se=(i,t)=>!Me(i,t),ee={attribute:!0,type:String,converter:Rt,reflect:!1,useDefault:!1,hasChanged:se};Symbol.metadata??=Symbol("metadata"),bt.litPropertyMetadata??=new WeakMap;var M=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=ee){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),r=this.getPropertyDescriptor(t,s,e);r!==void 0&&Ce(this.prototype,t,r)}}static getPropertyDescriptor(t,e,s){let{get:r,set:n}=Te(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:r,set(o){let b=r?.call(this);n?.call(this,o),this.requestUpdate(t,b,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??ee}static _$Ei(){if(this.hasOwnProperty(I("elementProperties")))return;let t=Le(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(I("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(I("properties"))){let e=this.properties,s=[...Re(e),...Ne(e)];for(let r of s)this.createProperty(r,e[r])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,r]of e)this.elementProperties.set(s,r)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let r=this._$Eu(e,s);r!==void 0&&this._$Eh.set(r,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let r of s)e.unshift(Tt(r))}else t!==void 0&&e.push(Tt(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Qt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),r=this.constructor._$Eu(t,s);if(r!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:Rt).toAttribute(e,s.type);this._$Em=t,n==null?this.removeAttribute(r):this.setAttribute(r,n),this._$Em=null}}_$AK(t,e){let s=this.constructor,r=s._$Eh.get(t);if(r!==void 0&&this._$Em!==r){let n=s.getPropertyOptions(r),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:Rt;this._$Em=r;let b=o.fromAttribute(e,n.type);this[r]=b??this._$Ej?.get(r)??b,this._$Em=null}}requestUpdate(t,e,s,r=!1,n){if(t!==void 0){let o=this.constructor;if(r===!1&&(n=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??se)(n,e)||s.useDefault&&s.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:r,wrapped:n},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),n!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),r===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,n]of this._$Ep)this[r]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[r,n]of s){let{wrapped:o}=n,b=this[r];o!==!0||this._$AL.has(r)||b===void 0||this.C(r,void 0,n,b)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};M.elementStyles=[],M.shadowRootOptions={mode:"open"},M[I("elementProperties")]=new Map,M[I("finalized")]=new Map,Pe?.({ReactiveElement:M}),(bt.reactiveElementVersions??=[]).push("2.1.2");var Dt=globalThis,re=i=>i,wt=Dt.trustedTypes,ie=wt?wt.createPolicy("lit-html",{createHTML:i=>i}):void 0,ce="$lit$",R=`lit$${Math.random().toFixed(9).slice(2)}$`,de="?"+R,Oe=`<${de}>`,P=document,q=()=>P.createComment(""),F=i=>i===null||typeof i!="object"&&typeof i!="function",Wt=Array.isArray,Ue=i=>Wt(i)||typeof i?.[Symbol.iterator]=="function",Nt=`[ 	
\f\r]`,V=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ne=/-->/g,ae=/>/g,L=RegExp(`>|${Nt}(?:([^\\s"'>=/]+)(${Nt}*=${Nt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),oe=/'/g,le=/"/g,pe=/^(?:script|style|textarea|title)$/i,jt=i=>(t,...e)=>({_$litType$:i,strings:t,values:e}),a=jt(1),E=jt(2),ns=jt(3),C=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),he=new WeakMap,H=P.createTreeWalker(P,129);function ue(i,t){if(!Wt(i)||!i.hasOwnProperty("raw"))throw Error("invalid template strings array");return ie!==void 0?ie.createHTML(t):t}var De=(i,t)=>{let e=i.length-1,s=[],r,n=t===2?"<svg>":t===3?"<math>":"",o=V;for(let b=0;b<e;b++){let p=i[b],g,m,f=-1,w=0;for(;w<p.length&&(o.lastIndex=w,m=o.exec(p),m!==null);)w=o.lastIndex,o===V?m[1]==="!--"?o=ne:m[1]!==void 0?o=ae:m[2]!==void 0?(pe.test(m[2])&&(r=RegExp("</"+m[2],"g")),o=L):m[3]!==void 0&&(o=L):o===L?m[0]===">"?(o=r??V,f=-1):m[1]===void 0?f=-2:(f=o.lastIndex-m[2].length,g=m[1],o=m[3]===void 0?L:m[3]==='"'?le:oe):o===le||o===oe?o=L:o===ne||o===ae?o=V:(o=L,r=void 0);let A=o===L&&i[b+1].startsWith("/>")?" ":"";n+=o===V?p+Oe:f>=0?(s.push(g),p.slice(0,f)+ce+p.slice(f)+R+A):p+R+(f===-2?b:A)}return[ue(i,n+(i[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},G=class i{constructor({strings:t,_$litType$:e},s){let r;this.parts=[];let n=0,o=0,b=t.length-1,p=this.parts,[g,m]=De(t,e);if(this.el=i.createElement(g,s),H.currentNode=this.el.content,e===2||e===3){let f=this.el.content.firstChild;f.replaceWith(...f.childNodes)}for(;(r=H.nextNode())!==null&&p.length<b;){if(r.nodeType===1){if(r.hasAttributes())for(let f of r.getAttributeNames())if(f.endsWith(ce)){let w=m[o++],A=r.getAttribute(f).split(R),O=/([.?@])?(.*)/.exec(w);p.push({type:1,index:n,name:O[2],strings:A,ctor:O[1]==="."?Ht:O[1]==="?"?Pt:O[1]==="@"?Ot:W}),r.removeAttribute(f)}else f.startsWith(R)&&(p.push({type:6,index:n}),r.removeAttribute(f));if(pe.test(r.tagName)){let f=r.textContent.split(R),w=f.length-1;if(w>0){r.textContent=wt?wt.emptyScript:"";for(let A=0;A<w;A++)r.append(f[A],q()),H.nextNode(),p.push({type:2,index:++n});r.append(f[w],q())}}}else if(r.nodeType===8)if(r.data===de)p.push({type:2,index:n});else{let f=-1;for(;(f=r.data.indexOf(R,f+1))!==-1;)p.push({type:7,index:n}),f+=R.length-1}n++}}static createElement(t,e){let s=P.createElement("template");return s.innerHTML=t,s}};function D(i,t,e=i,s){if(t===C)return t;let r=s!==void 0?e._$Co?.[s]:e._$Cl,n=F(t)?void 0:t._$litDirective$;return r?.constructor!==n&&(r?._$AO?.(!1),n===void 0?r=void 0:(r=new n(i),r._$AT(i,e,s)),s!==void 0?(e._$Co??=[])[s]=r:e._$Cl=r),r!==void 0&&(t=D(i,r._$AS(i,t.values),r,s)),t}var Lt=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,r=(t?.creationScope??P).importNode(e,!0);H.currentNode=r;let n=H.nextNode(),o=0,b=0,p=s[0];for(;p!==void 0;){if(o===p.index){let g;p.type===2?g=new Z(n,n.nextSibling,this,t):p.type===1?g=new p.ctor(n,p.name,p.strings,this,t):p.type===6&&(g=new Ut(n,this,t)),this._$AV.push(g),p=s[++b]}o!==p?.index&&(n=H.nextNode(),o++)}return H.currentNode=P,r}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},Z=class i{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,r){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=D(this,t,e),F(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==C&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Ue(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&F(this._$AH)?this._$AA.nextSibling.data=t:this.T(P.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,r=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=G.createElement(ue(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===r)this._$AH.p(e);else{let n=new Lt(r,this),o=n.u(this.options);n.p(e),this.T(o),this._$AH=n}}_$AC(t){let e=he.get(t.strings);return e===void 0&&he.set(t.strings,e=new G(t)),e}k(t){Wt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,r=0;for(let n of t)r===e.length?e.push(s=new i(this.O(q()),this.O(q()),this,this.options)):s=e[r],s._$AI(n),r++;r<e.length&&(this._$AR(s&&s._$AB.nextSibling,r),e.length=r)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=re(t).nextSibling;re(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},W=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,r,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=r,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(t,e=this,s,r){let n=this.strings,o=!1;if(n===void 0)t=D(this,t,e,0),o=!F(t)||t!==this._$AH&&t!==C,o&&(this._$AH=t);else{let b=t,p,g;for(t=n[0],p=0;p<n.length-1;p++)g=D(this,b[s+p],e,p),g===C&&(g=this._$AH[p]),o||=!F(g)||g!==this._$AH[p],g===l?t=l:t!==l&&(t+=(g??"")+n[p+1]),this._$AH[p]=g}o&&!r&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},Ht=class extends W{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}},Pt=class extends W{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}},Ot=class extends W{constructor(t,e,s,r,n){super(t,e,s,r,n),this.type=5}_$AI(t,e=this){if((t=D(this,t,e,0)??l)===C)return;let s=this._$AH,r=t===l&&s!==l||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,n=t!==l&&(s===l||r);r&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Ut=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){D(this,t)}};var We=Dt.litHtmlPolyfillSupport;We?.(G,Z),(Dt.litHtmlVersions??=[]).push("3.3.3");var fe=(i,t,e)=>{let s=e?.renderBefore??t,r=s._$litPart$;if(r===void 0){let n=e?.renderBefore??null;s._$litPart$=r=new Z(t.insertBefore(q(),n),n,void 0,e??{})}return r._$AI(i),r};var Bt=globalThis,c=class extends M{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=fe(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return C}};c._$litElement$=!0,c.finalized=!0,Bt.litElementHydrateSupport?.({LitElement:c});var je=Bt.litElementPolyfillSupport;je?.({LitElement:c});(Bt.litElementVersions??=[]).push("4.2.2");function u(i,t){customElements.get(i)||customElements.define(i,t)}var K=class extends c{constructor(){super(),this.version=""}render(){return a`<b>next2</b><span>Werkzeug bereit${this.version?a` · ${this.version}`:""}</span>`}};K.properties={version:{type:String}},K.styles=d`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;u("sw-hallo",K);var vt={dunkel:{grund:"#0b0f15",flaeche1:"#121821",flaeche2:"#18202b",flaeche3:"#202a37",linie:"rgba(255,255,255,.07)",linie2:"rgba(255,255,255,.12)",text:"#e8eef7",leise:"#8b98ab",leiser:"#5d6a7d"},hell:{grund:"#eef2f7",flaeche1:"#ffffff",flaeche2:"#f3f6fa",flaeche3:"#e3e8ef",linie:"rgba(15,23,42,.08)",linie2:"rgba(15,23,42,.14)",text:"#0f172a",leise:"#5b6b80",leiser:"#94a3b8"}},xt={dunkel:{akzent:"#2dd4bf","auf-akzent":"#042f2a",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c"},hell:{akzent:"#0d9488","auf-akzent":"#ffffff",sonne:"#b45309",gut:"#047857",schlecht:"#dc2626",info:"#2563eb",warnung:"#c2410c"}},It={st:"#6f97e8",gr:"#60a5fa",fh:"#fb923c",ww:"#f87171",en:"#facc15",gs:"#fbbf24",lu:"#67e8f9",rb:"#c4b5fd",wp:"#ef4444",ev:"#60a5fa",wx:"#38bdf8",ga:"#4ade80",sf:"#f43f5e",pl:"#06b6d4",bt:"#a78bfa",dt:"#e879f9",wa:"#94a3b8",sp:"#fde047",mu:"#84cc16",li:"#fde68a",ef:"#2dd4bf",ab:"#34d399",sr:"#c084fc",mk:"#f472b6"},yt={familie:'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',anzeige:"700 40px/1.1",titel:"700 24px/1.2",abschnitt:"600 17px/1.3",text:"500 14px/1.45",klein:"500 12px/1.4",etikett:"700 10.5px/1.3"},Vt={1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px",12:"48px"},qt={chip:"999px",knopf:"12px",karte:"18px",flaeche:"22px"},me={dunkel:{ebene1:"0 4px 14px rgba(0,0,0,.25)",ebene2:"0 12px 30px rgba(0,0,0,.5)"},hell:{ebene1:"0 2px 8px rgba(15,23,42,.06)",ebene2:"0 12px 30px rgba(15,23,42,.14)"}},Ft={schnell:"120ms",normal:"220ms",ruhig:"600ms",kurve:"cubic-bezier(.2,.8,.2,1)"},Gt=(i,t)=>`--sw-${i}: var(--sw-thema-${i}, ${t});`,z=(i,t="")=>Object.entries(i).map(([e,s])=>Gt(t+e,s)).join(`
  `),Be=Object.entries(yt).filter(([i])=>i!=="familie").map(([i,t])=>Gt(`schrift-${i}`,`${t} var(--sw-schrift-familie)`)).join(`
  `),$t=`
:host {
  ${z(vt.dunkel)}
  ${z(xt.dunkel)}
  ${z(It,"modul-")}
  ${Gt("schrift-familie",yt.familie)}
  ${Be}
  ${z(Vt,"abstand-")}
  ${z(qt,"rund-")}
  ${z(me.dunkel,"schatten-")}
  ${z(Ft,"zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${z(vt.hell)}
  ${z(xt.hell)}
  ${z(me.hell,"schatten-")}
  color-scheme: light;
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`,ge=d`${gt($t)}`,be=[...$t.matchAll(/(--sw-[a-z0-9-]+):/g)].map(i=>i[1]).filter((i,t,e)=>e.indexOf(i)===t);var X=class extends c{constructor(){super(),this.hell=!1}render(){return a`<slot></slot>`}};X.properties={hell:{type:Boolean,reflect:!0}},X.styles=[ge,d`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];u("sw-wurzel",X);var kt=class extends c{render(){let t=e=>a`<div class="feld"><i style="background:var(--sw-${e})"></i><b>${e}</b><small>--sw-${e}</small></div>`;return a`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(vt.dunkel).map(t)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(xt.dunkel).map(t)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(It).map(e=>a`<span class="modul" style="border-color:var(--sw-modul-${e})">${e}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(yt).filter(e=>e!=="familie").map(e=>a`<div><code>${e}</code><span style="font:var(--sw-schrift-${e})${e==="etikett"?";letter-spacing:.12em;text-transform:uppercase":""}">${e==="anzeige"?"71 %":"Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(Vt).map(e=>a`<i class="ab" style="width:var(--sw-abstand-${e});height:var(--sw-abstand-${e})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(qt).map(e=>a`<div class="rund" style="border-radius:var(--sw-rund-${e})">${e}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(Ft).map(([e,s])=>e==="kurve"?l:a`<span>${e} ${s}</span>`)}</div>
          </section>
        </div>
      </div>`}};kt.styles=d`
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
  `;u("sw-token-tafel",kt);var _t=class extends c{render(){return a`<slot></slot>`}};_t.styles=d`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;u("sw-etikett",_t);var $=i=>i&&i!=="neutral"?`var(--sw-${i})`:"var(--sw-leise)",y=d`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`;function x(i,t,e={}){i.dispatchEvent(new CustomEvent(t,{detail:e,bubbles:!0,composed:!0}))}var Y=class extends c{constructor(){super(),this.art="neutral",this.punkt=!1}updated(){this.style.setProperty("--c",$(this.art))}render(){return a`${this.punkt?a`<i></i>`:""}<slot></slot>`}};Y.properties={art:{type:String,reflect:!0},punkt:{type:Boolean}},Y.styles=d`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;u("sw-chip",Y);var we={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ve=i=>(...t)=>({_$litDirective$:i,values:t}),At=class{constructor(t){}get _$AU(){return this._$AM._$AU}_$AT(t,e,s){this._$Ct=t,this._$AM=e,this._$Ci=s}_$AS(t,e){return this.update(t,e)}update(t,e){return this.render(...e)}};var J=class extends At{constructor(t){if(super(t),this.it=l,t.type!==we.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(t){if(t===l||t==null)return this._t=void 0,this.it=t;if(t===C)return t;if(typeof t!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(t===this.it)return this._t;this.it=t;let e=[t];return e.raw=e,this._t={_$litType$:this.constructor.resultType,strings:e,values:[]}}};J.directiveName="unsafeHTML",J.resultType=1;var xe=ve(J);var Zt=null;function ye(i,t){if(!Zt){let e=customElements.get("fenster-heizung-panel");if(!e)return"";Zt=Object.create(e.prototype)}try{return Zt._gx(i,t)||""}catch{return""}}var Q=class extends c{constructor(){super(),this.name="",this.groesse=24}render(){let t=ye(this.name,this.groesse);return t?a`${xe(t)}`:a`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${l}`}};Q.properties={name:{type:String},groesse:{type:Number}},Q.styles=d`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;u("sw-symbol",Q);var tt=class extends c{constructor(){super(),this.art="normal",this.gesperrt=!1,this.symbol="",this.klein=!1}_klick(t){this.gesperrt&&(t.stopPropagation(),t.preventDefault())}render(){return a`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt?"true":"false"} @click=${this._klick}>${this.symbol?a`<sw-symbol name=${this.symbol} groesse=${this.klein?16:20}></sw-symbol>`:l}<slot></slot></button>`}};tt.properties={art:{type:String,reflect:!0},gesperrt:{type:Boolean,reflect:!0},symbol:{type:String},klein:{type:Boolean,reflect:!0}},tt.styles=[y,d`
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
  `];u("sw-knopf",tt);var et=class extends c{constructor(){super(),this.optionen=[],this.wert="",this.beschriftung=""}_setze(t){t!==this.wert&&(this.wert=t,x(this,"sw-wechsel",{wert:t}))}_taste(t){let e=this.optionen.findIndex(n=>n.wert===this.wert),s=t.key==="ArrowRight"?1:t.key==="ArrowLeft"?-1:0;if(!s||!this.optionen.length)return;t.preventDefault();let r=this.optionen[(e+s+this.optionen.length)%this.optionen.length];this._setze(r.wert),this.updateComplete.then(()=>this.renderRoot.querySelector('[aria-checked="true"]')?.focus())}render(){return a`<div role="radiogroup" aria-label=${this.beschriftung||"Auswahl"} @keydown=${this._taste}>${this.optionen.map(t=>a`
      <button role="radio" aria-checked=${t.wert===this.wert?"true":"false"} tabindex=${t.wert===this.wert?0:-1} @click=${()=>this._setze(t.wert)}>${t.text}</button>`)}</div>`}};et.properties={optionen:{type:Array},wert:{type:String,reflect:!0},beschriftung:{type:String}},et.styles=[y,d`
    :host { display: inline-flex; }
    div { display: flex; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie2); border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { background: var(--sw-flaeche3); color: var(--sw-text); }
  `];u("sw-umschalter",et);var st=class extends c{constructor(){super(),this.an=!1,this.gesperrt=!1,this.beschriftung=""}_um(){this.gesperrt||(this.an=!this.an,x(this,"sw-wechsel",{an:this.an}))}render(){return a`<button role="switch" aria-checked=${this.an?"true":"false"} aria-label=${this.beschriftung||"Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`}};st.properties={an:{type:Boolean,reflect:!0},gesperrt:{type:Boolean,reflect:!0},beschriftung:{type:String}},st.styles=[y,d`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: var(--sw-leise);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-akzent); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];u("sw-schalter",st);var rt=class extends c{constructor(){super(),this.titel="",this.symbol="",this.wert="",this.einheit="",this.art="neutral",this.zustand="normal",this.hinweis="",this.aktion="",this.unter=""}_aktion(){x(this,"sw-aktion",{titel:this.titel,zustand:this.zustand})}_kopf(){return a`<div class="h">${this.symbol?a`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>`:l}<span>${this.titel}</span></div>`}render(){let t=this.zustand;return t==="laedt"?a`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`:t==="fehler"?a`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis||"Kein Wert"}</div>${this.aktion?a`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>`:l}</div>`:t==="leer"?a`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis||"Noch nicht eingerichtet."}</div>
        ${this.aktion?a`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>`:l}</div>`:a`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art==="neutral"?"var(--sw-text)":$(this.art)}">${this.wert}${this.einheit?a`<small>${this.einheit}</small>`:l}</div>
      ${this.unter?a`<div class="u">${this.unter}</div>`:l}<slot name="verlauf"></slot></div>`}};rt.properties={titel:{type:String},symbol:{type:String},wert:{type:String},einheit:{type:String},art:{type:String},zustand:{type:String,reflect:!0},hinweis:{type:String},aktion:{type:String},unter:{type:String}},rt.styles=d`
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
  `;u("sw-kennzahl",rt);var it=class extends c{constructor(){super(),this.symbol="",this.titel="",this.unter="",this.wert="",this.oeffnen=!1}_los(){this.oeffnen&&x(this,"sw-oeffnen",{titel:this.titel})}_taste(t){this.oeffnen&&(t.key==="Enter"||t.key===" ")&&(t.preventDefault(),this._los())}render(){return a`<div class="z" role=${this.oeffnen?"button":"listitem"} tabindex=${this.oeffnen?0:-1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol?a`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>`:l}
      <div class="t"><b>${this.titel}</b>${this.unter?a`<small>${this.unter}</small>`:l}</div>
      ${this.wert?a`<span class="w">${this.wert}</span>`:l}<slot name="ende"></slot>${this.oeffnen?a`<span class="p" aria-hidden="true">›</span>`:l}</div>`}};it.properties={symbol:{type:String},titel:{type:String},unter:{type:String},wert:{type:String},oeffnen:{type:Boolean,reflect:!0}},it.styles=[y,d`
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
  `];u("sw-zeile",it);var nt=class extends c{constructor(){super(),this.titel=""}render(){return a`${this.titel?a`<div class="e">${this.titel}</div>`:l}<div role="list"><slot></slot></div>`}};nt.properties={titel:{type:String}},nt.styles=d`
    :host { display: block; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;u("sw-liste",nt);var at=class extends c{constructor(){super(),this.wert=0,this.art="akzent",this.groesse=80,this.text="",this.symbol="",this.beschriftung=""}render(){let t=this.groesse,e=Math.max(4,Math.round(t*.11)),s=(t-e)/2,r=2*Math.PI*s,n=Math.max(0,Math.min(100,Number(this.wert)||0)),o=r*n/100;return a`<svg width=${t} height=${t} viewBox="0 0 ${t} ${t}" role="img" aria-label=${this.beschriftung||`${Math.round(n)} %`}>
        ${E`<circle cx=${t/2} cy=${t/2} r=${s} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${e}></circle>
        <circle class="v" cx=${t/2} cy=${t/2} r=${s} fill="none" stroke=${$(this.art)} stroke-width=${e} stroke-linecap="round" stroke-dasharray="${o} ${r}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(t*.24)}px">${this.symbol?a`<sw-symbol name=${this.symbol} groesse=${Math.round(t*.5)}></sw-symbol>`:this.text||l}</div>`}};at.properties={wert:{type:Number},art:{type:String},groesse:{type:Number},text:{type:String},symbol:{type:String},beschriftung:{type:String}},at.styles=d`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;u("sw-ring",at);var ot=class extends c{constructor(){super(),this.zustand="leer",this.symbol="",this.titel="",this.text="",this.aktion=""}render(){let t=this.zustand;return a`<div class="b" role=${t==="fehler"?"alert":"status"} aria-busy=${t==="laedt"?"true":"false"}>
      ${t==="laedt"?a`<span class="dreh" aria-hidden="true"></span>`:this.symbol?a`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>`:l}
      <b>${this.titel||(t==="laedt"?"Lädt …":t==="fehler"?"Das hat nicht geklappt":"Noch leer")}</b>
      ${this.text?a`<p>${this.text}</p>`:l}
      ${this.aktion&&t!=="laedt"?a`<sw-knopf art=${t==="leer"?"haupt":"normal"} @click=${()=>x(this,"sw-aktion",{zustand:t})}>${this.aktion}</sw-knopf>`:l}</div>`}};ot.properties={zustand:{type:String,reflect:!0},symbol:{type:String},titel:{type:String},text:{type:String},aktion:{type:String}},ot.styles=d`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: color-mix(in srgb, var(--sw-flaeche1) 60%, transparent); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;u("sw-bereich",ot);function ke(i){if(!(i>0))return 1;let t=Math.pow(10,Math.floor(Math.log10(i))),e=i/t;return(e<=1?1:e<=2?2:e<=2.5?2.5:e<=5?5:10)*t}var $e=(i,t)=>i.toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:t}),lt=class extends c{constructor(){super(),this.typ="balken",this.beschriftungen=[],this.reihen=[],this.gestapelt=!1,this.einheit="",this.hoehe=200,this.dezimal=1,this.auswahl=-1,this.titel="",this._b=600}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(t=>{let e=Math.round(t[0].contentRect.width);e>0&&e!==this._b&&(this._b=e)}),this._ro.observe(this)}disconnectedCallback(){this._ro?.disconnect(),super.disconnectedCallback()}willUpdate(t){t.has("beschriftungen")&&this.auswahl>=this.beschriftungen.length&&(this.auswahl=-1)}_waehle(t){let e=this.beschriftungen.length,s=t<0||t>=e?-1:t;s!==this.auswahl&&(this.auswahl=s,x(this,"sw-auswahl",{index:s}))}_taste(t){let e=this.beschriftungen.length;if(e)if(t.key==="ArrowRight"||t.key==="ArrowLeft"){t.preventDefault();let s=t.key==="ArrowRight"?1:-1;this._waehle(this.auswahl<0?s>0?0:e-1:Math.max(0,Math.min(e-1,this.auswahl+s)))}else t.key==="Escape"&&this._waehle(-1)}render(){let t=this.beschriftungen.length,e=this.reihen||[],s=38,r=Math.max(120,this._b-s),n=this.hoehe,o=8,b=h=>e.reduce((v,k)=>v+Math.max(0,k.werte[h]??0),0),p=this.gestapelt?Math.max(0,...Array.from({length:t},(h,v)=>b(v))):Math.max(0,...e.flatMap(h=>h.werte.map(v=>v??0))),g=ke(p),m=h=>o+(n-o)*(1-h/g),f=t?r/t:r,w=[];for(let h of[0,.5,1])w.push(E`<line x1="0" x2=${r} y1=${m(g*h)} y2=${m(g*h)} stroke="var(--sw-linie)" stroke-width="1"></line>`);if(this.typ==="balken"){let h=this.gestapelt?1:Math.max(1,e.length),v=Math.max(2,f*.62/h);for(let k=0;k<t;k++){let N=0;e.forEach((_,S)=>{let U=Math.max(0,_.werte[k]??0);if(!U)return;let ze=k*f+(f-v*h)/2+(this.gestapelt?0:S*v),Yt=this.gestapelt?m(N+U):m(U),Se=(this.gestapelt?m(N):m(0))-Yt;N+=this.gestapelt?U:0,w.push(E`<rect x=${ze} y=${Yt} width=${v-(this.gestapelt?0:1)} height=${Math.max(0,Se)} rx=${Math.min(4,v/3)} fill=${$(_.art)} opacity=${this.auswahl>=0&&this.auswahl!==k?.45:1}></rect>`)})}}else e.forEach((h,v)=>{let k="",N=!1;if(h.werte.forEach((_,S)=>{if(_==null){N=!1;return}k+=`${N?"L":"M"}${(S+.5)*f},${m(_)} `,N=!0}),v===0&&e.length===1&&k){let _=h.werte.map((S,U)=>S==null?null:[(U+.5)*f,m(S)]).filter(Boolean);_.length>1&&w.push(E`<path d="M${_[0][0]},${m(0)} ${_.map(S=>`L${S[0]},${S[1]}`).join(" ")} L${_[_.length-1][0]},${m(0)} Z" fill=${$(h.art)} opacity="0.14"></path>`)}w.push(E`<path d=${k} fill="none" stroke=${$(h.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`),this.auswahl>=0&&h.werte[this.auswahl]!=null&&w.push(E`<circle cx=${(this.auswahl+.5)*f} cy=${m(h.werte[this.auswahl])} r="5" fill=${$(h.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`)});this.auswahl>=0&&w.push(E`<line x1=${(this.auswahl+.5)*f} x2=${(this.auswahl+.5)*f} y1=${o} y2=${n} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);for(let h=0;h<t;h++)w.push(E`<rect class="f" x=${h*f} y="0" width=${f} height=${n} @click=${()=>this._waehle(h===this.auswahl?-1:h)} @pointerenter=${v=>{v.pointerType==="mouse"&&this._waehle(h)}}></rect>`);let A=Math.max(1,Math.ceil(t/7)),O=this.beschriftungen.map((h,v)=>[h,v]).filter(([,h])=>h%A===0||h===t-1),j=this.auswahl,Ae=s+(j+.5)*f,Ee=Math.min(Math.max(Ae,80),this._b-80);return a`
      ${e.length>1?a`<div class="leg">${e.map(h=>a`<span><i style="background:${$(h.art)}"></i>${h.name}</span>`)}</div>`:l}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel||"Diagramm"} @keydown=${this._taste} @pointerleave=${h=>{h.pointerType==="mouse"&&this._waehle(-1)}}>
        ${[0,.5,1].map(h=>a`<span class="y" style="top:${m(g*h)}px">${$e(g*h,g<10?1:0)}</span>`)}
        <svg width=${this._b} height=${n} viewBox="${-s} 0 ${this._b} ${n}">${w}</svg>
        ${j>=0?a`<div class="tip" style="left:${Ee}px" role="status"><b>${this.beschriftungen[j]}</b>${e.map(h=>a`<div><i style="background:${$(h.art)}"></i>${h.name}: ${h.werte[j]==null?"–":`${$e(h.werte[j],this.dezimal)} ${this.einheit}`}</div>`)}</div>`:l}
      </div>
      <div class="x">${O.map(([h,v])=>a`<span style="left:${s+(v+.5)*f}px">${h}</span>`)}</div>`}};lt.properties={typ:{type:String},beschriftungen:{type:Array},reihen:{type:Array},gestapelt:{type:Boolean},einheit:{type:String},hoehe:{type:Number},dezimal:{type:Number},auswahl:{type:Number},titel:{type:String},_b:{state:!0}},lt.styles=[y,d`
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
  `];u("sw-diagramm",lt);var Ie='button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';function Ve(i){let t=[],e=s=>{let r=s instanceof HTMLSlotElement?s.assignedElements({flatten:!0}):Array.from(s.children);for(let n of r){let o=n;o.matches?.(Ie)&&!o.hasAttribute("inert")&&o.offsetParent!==null&&t.push(o),o.shadowRoot&&e(o.shadowRoot),e(o)}};return e(i),[...new Set(t)]}var ht=class extends c{constructor(){super();this._vorher=null;this._mq=window.matchMedia("(max-width: 640px)");this._mqH=()=>{this._schmal=this._mq.matches};this._start=-1;this._taste=e=>{if(!this.offen)return;if(e.key==="Escape"){e.stopPropagation(),e.preventDefault(),this.schliessen();return}if(e.key!=="Tab")return;let s=Ve(this.renderRoot);if(!s.length)return;let r=document.activeElement;for(;r&&r.shadowRoot?.activeElement;)r=r.shadowRoot.activeElement;let n=s.indexOf(r);e.preventDefault(),s[(n+(e.shiftKey?-1:1)+s.length)%s.length].focus()};this.offen=!1,this.titel="",this.unten=!1,this.breite=470,this._schmal=!1,this._zug=0}connectedCallback(){super.connectedCallback(),this._mq.addEventListener("change",this._mqH),this._mqH(),document.addEventListener("keydown",this._taste,!0)}disconnectedCallback(){this._mq.removeEventListener("change",this._mqH),document.removeEventListener("keydown",this._taste,!0),super.disconnectedCallback()}updated(e){if(e.has("offen"))if(this.offen){let s=document.activeElement;for(;s&&s.shadowRoot?.activeElement;)s=s.shadowRoot.activeElement;this._vorher=s||null,requestAnimationFrame(()=>this.renderRoot.querySelector(".b")?.focus({preventScroll:!0}))}else e.get("offen")===!0&&(this._zug=0,this._vorher?.focus?.())}schliessen(){this.offen&&(this.offen=!1,x(this,"sw-schliessen"))}_ab(e){this._start=e.clientY,e.target.setPointerCapture?.(e.pointerId)}_zieh(e){this._start>=0&&(this._zug=Math.max(0,e.clientY-this._start))}_los(){this._start<0||(this._start=-1,this._zug>80?this.schliessen():this._zug=0)}render(){let e=this.unten||this._schmal;return a`<div class="hg" @click=${()=>this.schliessen()}></div>
      <div class="b ${e?"unten":"seite"}" tabindex="-1" role="dialog" aria-modal="true" aria-label=${this.titel||"Blatt"} style="--breite:${this.breite}px;--zug:${this._zug}px">
        ${e?a`<div class="griff" aria-hidden="true" @pointerdown=${this._ab} @pointermove=${this._zieh} @pointerup=${this._los} @pointercancel=${this._los}></div>`:l}
        <div class="k"><slot name="symbol"></slot><b>${this.titel}</b><button class="x" aria-label="Schließen" @click=${()=>this.schliessen()}>✕</button></div>
        <div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`}};ht.properties={offen:{type:Boolean,reflect:!0},titel:{type:String},unten:{type:Boolean,reflect:!0},breite:{type:Number},_schmal:{state:!0},_zug:{state:!0}},ht.styles=[y,d`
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
  `];u("sw-blatt",ht);var ct=class extends c{constructor(){super(),this.anzahl=0,this.laeuft=!1}render(){let t=this.anzahl;return a`<div class="l" role="region" aria-label="Ungespeicherte Änderungen"><i></i><span>${t===1?"1 Änderung":`${t} Änderungen`}<span class="lang"> nicht gespeichert</span></span>
      <sw-knopf art="leise" klein @click=${()=>x(this,"sw-verwerfen")}>Verwerfen</sw-knopf>
      <sw-knopf art="haupt" klein ?gesperrt=${this.laeuft} @click=${()=>x(this,"sw-speichern")}>${this.laeuft?"Speichert …":"Speichern"}</sw-knopf></div>`}};ct.properties={anzahl:{type:Number,reflect:!0},laeuft:{type:Boolean}},ct.styles=d`
    :host { display: block; }
    :host([anzahl="0"]), :host(:not([anzahl])) { display: none; }
    .l { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--sw-linie2); background: var(--sw-flaeche2); font: var(--sw-schrift-text); font-weight: 600; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--sw-sonne); flex: none; }
    span { flex: 1; }
    .lang { flex: none; }
    @media (max-width: 640px) { .lang { display: none; } }
  `;u("sw-speichern-leiste",ct);var dt=class extends c{constructor(){super();this._t=0;this._text="",this._art="gut",this._rg=null,this._sichtbar=!1}zeige(e,s={}){this._text=e,this._art=s.art||"gut",this._rg=s.rueckgaengig||null,this._sichtbar=!0,clearTimeout(this._t),this._t=window.setTimeout(()=>{this._sichtbar=!1},s.dauer??4e3)}_zurueck(){let e=this._rg;this._sichtbar=!1,clearTimeout(this._t),e?.()}render(){let e=this._art==="schlecht"?"!":this._art==="info"?"i":"✓";return a`<div class="r ${this._sichtbar?"an":""}" role="status" aria-live="polite" ?inert=${!this._sichtbar}>
      <b class="z" style="color:var(--sw-${this._art==="info"?"info":this._art})">${e}</b><span>${this._text}</span>
      ${this._rg?a`<button @click=${this._zurueck}>Rückgängig</button>`:l}</div>`}};dt.properties={_text:{state:!0},_art:{state:!0},_rg:{state:!0},_sichtbar:{state:!0}},dt.styles=[y,d`
    :host { position: fixed; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; z-index: 60; pointer-events: none; }
    @media (min-width: 900px) { :host { justify-content: flex-end; right: 20px; bottom: 20px; } }
    .r { display: flex; align-items: center; gap: 12px; min-width: 240px; max-width: min(92vw, 420px); padding: 10px 12px 10px 14px; border-radius: 14px;
      background: var(--sw-flaeche3); border: 1px solid var(--sw-linie2); box-shadow: var(--sw-schatten-ebene2); font: var(--sw-schrift-text); font-weight: 600;
      color: var(--sw-text); transform: translateY(20px); opacity: 0; transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), opacity var(--sw-zeit-normal); pointer-events: auto; }
    .r.an { transform: none; opacity: 1; }
    .z { font-weight: 800; }
    span { flex: 1; }
    button { border: 0; background: none; color: var(--sw-akzent); font: inherit; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  `];u("sw-rueckmeldung",dt);function Kt(i,t={},e=null){let s=e?.closest?.("sw-wurzel")||document.querySelector("sw-wurzel")||document.body,r=s.querySelector(":scope > sw-rueckmeldung");return r||(r=document.createElement("sw-rueckmeldung"),s.append(r)),r.zeige(i,t),r}var Et=class extends c{render(){let t=a`<svg slot="verlauf" height="30" viewBox="0 0 200 30" width="100%" preserveAspectRatio="none"><path d="M0 28 C30 27 50 22 70 16 S110 4 130 6 160 14 200 20" fill="none" stroke="var(--sw-sonne)" stroke-width="2.5"/></svg>`;return a`
      <sw-etikett>Kennzahl – vier Zustände</sw-etikett>
      <div class="g4">
        <div><sw-kennzahl titel="Solar jetzt" symbol="pvRoof" wert="3,2" einheit="kW" art="sonne">${t}</sw-kennzahl><div class="cap">normal</div></div>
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
      <div class="r">${["house","pvRoof","battery","grid","car","washer","thermostat","windowOpen","flow","weather","bell","tune"].map(e=>a`<sw-symbol name=${e} groesse="36"></sw-symbol>`)}</div>`}};Et.styles=d`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sw-abstand-4); }
    sw-etikett { margin: var(--sw-abstand-6) 0 var(--sw-abstand-3); }
    sw-etikett:first-child { margin-top: 0; }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); align-items: center; }
    .cap { font: var(--sw-schrift-klein); color: var(--sw-leiser); margin-top: var(--sw-abstand-2); }
  `;u("sw-bausteine-tafel",Et);var qe=Array.from({length:19},(i,t)=>`${t+1}.`),Fe=[4.1,3.2,9.8,5.1,3.6,10.2,7.5,8.1,6.9,7.4,5,8.8,9.3,7.9,6.1,5.4,4.2,6.6,9.8],Ge=[1.2,.8,1.6,.9,.7,1.9,1.3,1.8,.9,1.1,1.6,1.2,1.9,1.5,.9,.8,.7,1.3,1.6],Ze=[2.1,2.9,3.6,3,2.2,3.9,2.5,3.8,1.9,2.3,1.4,2.6,2.9,2.2,3.1,4.4,3.3,2.1,.4],zt=class extends c{render(){return a`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${qe}
            .reihen=${[{name:"Sonne",art:"sonne",werte:Fe},{name:"Akku",art:"gut",werte:Ge},{name:"Netz",art:"schlecht",werte:Ze}]}></sw-diagramm></div>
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
      </div>`}};zt.styles=d`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; background: var(--sw-flaeche1); border: 1px solid var(--sw-linie); border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
  `;u("sw-bausteine-tafel2",zt);var Ke={muell:"fenster_heizung/mu_get"},Xt="sw-n2-abo-",Xe=2e5,Ye=5e3;function Je(i,t){return i===t?!0:!i||!t?!1:i.state===t.state&&!!i.last_updated&&i.last_updated===t.last_updated}var St=class{constructor(){this.beob=new Map;this.abos=new Map;this.zaehler={hass:0,geweckt:0,abo:0}}get hass(){return this._hass}zustand(t){return this._hass?.states?.[t]}setHass(t){let e=this._hass;if(this._hass=t,this.zaehler.hass++,!t)return;if(e?.connection!==t.connection)for(let[r,n]of this.abos)n.hoerer.size&&this.neuVerbinden(r,n);let s=new Set;for(let[r,n]of this.beob)(!e||!Je(e.states?.[r],t.states?.[r]))&&n.forEach(o=>s.add(o));this.zaehler.geweckt+=s.size,s.forEach(r=>{try{r()}catch(n){console.error("[next2] Beobachter",n)}})}beobachte(t,e){let s=[...new Set(t)];for(let r of s){let n=this.beob.get(r);n||this.beob.set(r,n=new Set),n.add(e)}return()=>{for(let r of s){let n=this.beob.get(r);n?.delete(e),n&&!n.size&&this.beob.delete(r)}}}abo(t,e){let s=this.abos.get(t);if(!s){s={stand:{nr:0,laedt:!0,veraltet:!1},hoerer:new Set};let n=this.lies(t);n!==void 0&&(s.stand={wert:n,nr:0,laedt:!0,veraltet:!0}),this.abos.set(t,s)}s.ende&&(clearTimeout(s.ende),s.ende=void 0),s.hoerer.add(e),s.ab||this.verbinden(t,s);let r=s;return()=>{r.hoerer.delete(e),!r.hoerer.size&&!r.ende&&(r.ende=setTimeout(()=>{r.ende=void 0,this.trennen(r)},Ye))}}stand(t){return this.abos.get(t)?.stand??{nr:0,laedt:!0,veraltet:!1}}aktiveAbos(){return[...this.abos].filter(([,t])=>!!t.ab).map(([t])=>t)}melde(t){this.zaehler.abo++,t.hoerer.forEach(e=>{try{e()}catch(s){console.error("[next2] Abo",s)}})}setze(t,e,s,r){e.stand={wert:s,nr:r,laedt:!1,veraltet:!1},this.schreib(t,s),this.melde(e)}verbinden(t,e){let s=this._hass?.connection;if(e.con=s,!s?.subscribeMessage){e.ab=Promise.resolve(void 0),this.ersatz(t,e);return}e.ab=s.subscribeMessage(r=>{let n=r;this.setze(t,e,n.daten,n.nr??e.stand.nr+1)},{type:"fenster_heizung/abo",modul:t}).catch(async r=>{r?.code==="unknown_command"||r?.code==="not_supported"?await this.ersatz(t,e):(e.stand={...e.stand,laedt:!1,fehler:r?.message||String(r)},this.melde(e))})}async ersatz(t,e){let s=Ke[t];if(!s||!this._hass?.callWS){e.stand={...e.stand,laedt:!1,fehler:"Keine Verbindung"},this.melde(e);return}try{this.setze(t,e,await this._hass.callWS({type:s}),e.stand.nr+1)}catch(r){e.stand={...e.stand,laedt:!1,fehler:r?.message||String(r)},this.melde(e)}}trennen(t){let e=t.ab;t.ab=void 0,e?.then(s=>{try{s?.()}catch{}})}neuVerbinden(t,e){e.con!==this._hass?.connection&&(this.trennen(e),this.verbinden(t,e))}lies(t){try{let e=sessionStorage.getItem(Xt+t);return e?JSON.parse(e):void 0}catch{return}}schreib(t,e){try{let s=JSON.stringify(e);s.length<=Xe?sessionStorage.setItem(Xt+t,s):sessionStorage.removeItem(Xt+t)}catch{}}},T=new St;var pt=class{constructor(t,e){this.host=t;this.ids=e;t.addController(this)}hostConnected(){this.neu()}hostDisconnected(){this.ab?.(),this.ab=void 0}neu(){this.ab?.(),this.ab=T.beobachte(this.ids(),()=>this.host.requestUpdate())}zustand(t){return T.zustand(t)}wert(t){return T.zustand(t)?.state}},ut=class{constructor(t,e){this.host=t;this.modul=e;t.addController(this)}hostConnected(){this.ab=T.abo(this.modul,()=>this.host.requestUpdate())}hostDisconnected(){this.ab?.(),this.ab=void 0}get stand(){return T.stand(this.modul)}get wert(){return this.stand.wert}};var _e="binary_sensor.strom_waerme_muell_rausstellen";function Qe(i){return i==null?"–":i===0?"heute":i===1?"morgen":`in ${i} Tagen`}var Mt=class extends c{constructor(){super(...arguments);this.aufbauten=0;this.abo=new ut(this,"muell");this.ent=new pt(this,()=>[_e])}updated(){this.aufbauten++}render(){let e=this.abo.stand,s=(e.wert?.bins||[]).filter(p=>p.days!=null&&p.state!=="skip").sort((p,g)=>(p.days??99)-(g.days??99))[0],r=e.fehler&&!e.wert?"fehler":e.laedt&&!e.wert?"laedt":e.wert&&e.wert.on===!1?"leer":"normal",n=this.ent.zustand(_e),o=n?.state==="on",b=n?.attributes?.arten||[];return a`
      <sw-kennzahl titel="Nächste Abholung" symbol="bin" art="modul-mu" zustand=${r}
        wert=${s?s.name:""} unter=${s?Qe(s.days)+(e.veraltet?" · wird aktualisiert":""):""}
        hinweis=${r==="fehler"?e.fehler||"":"Müllabfuhr ist ausgeschaltet"} aktion=${r==="leer"?"Einrichten":"Erneut versuchen"}></sw-kennzahl>
      <sw-kennzahl titel="Tonne rausstellen" symbol="bin" art=${o?"warnung":"gut"} zustand=${n?"normal":"laedt"}
        wert=${o?"Ja":"Nein"} unter=${o?b.join(", "):"heute nichts"}></sw-kennzahl>
    `}};Mt.styles=d`
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--sw-abstand-3); }
  `;u("sw-test-muell",Mt);var ts={stufe:"N1.5",tokensCss:$t,tokenNamen:be,rueckmeldung:Kt,daten:T};globalThis.swNext2=ts;})();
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
