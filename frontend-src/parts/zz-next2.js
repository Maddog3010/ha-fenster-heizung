/* next2 – neue Oberfläche (Lit + TypeScript). Automatisch aus frontend-next2/ erzeugt (esbuild). Nicht von Hand ändern. */
"use strict";(()=>{var et=globalThis,tt=et.ShadowRoot&&(et.ShadyCSS===void 0||et.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,wt=Symbol(),Ft=new WeakMap,ce=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==wt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(tt&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=Ft.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&Ft.set(t,e))}return e}toString(){return this.cssText}},B=r=>new ce(typeof r=="string"?r:r+"",void 0,wt),h=(r,...e)=>{let t=r.length===1?r[0]:e.reduce((s,i,a)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[a+1],r[0]);return new ce(t,r,wt)},qt=(r,e)=>{if(tt)r.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),i=et.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=t.cssText,r.appendChild(s)}},xt=tt?r=>r:r=>r instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return B(t)})(r):r;var{is:Hs,defineProperty:Ds,getOwnPropertyDescriptor:Ps,getOwnPropertyNames:Ws,getOwnPropertySymbols:Bs,getPrototypeOf:Us}=Object,st=globalThis,Zt=st.trustedTypes,Os=Zt?Zt.emptyScript:"",js=st.reactiveElementPolyfillSupport,ue=(r,e)=>r,vt={toAttribute(r,e){switch(e){case Boolean:r=r?Os:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,e){let t=r;switch(e){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},Jt=(r,e)=>!Hs(r,e),Kt={attribute:!0,type:String,converter:vt,reflect:!1,useDefault:!1,hasChanged:Jt};Symbol.metadata??=Symbol("metadata"),st.litPropertyMetadata??=new WeakMap;var U=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Kt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(e,s,t);i!==void 0&&Ds(this.prototype,e,i)}}static getPropertyDescriptor(e,t,s){let{get:i,set:a}=Ps(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:i,set(o){let l=i?.call(this);a?.call(this,o),this.requestUpdate(e,l,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Kt}static _$Ei(){if(this.hasOwnProperty(ue("elementProperties")))return;let e=Us(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(ue("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(ue("properties"))){let t=this.properties,s=[...Ws(t),...Bs(t)];for(let i of s)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,i]of t)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let i=this._$Eu(t,s);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let i of s)t.unshift(xt(i))}else e!==void 0&&t.push(xt(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return qt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,s);if(i!==void 0&&s.reflect===!0){let a=(s.converter?.toAttribute!==void 0?s.converter:vt).toAttribute(t,s.type);this._$Em=e,a==null?this.removeAttribute(i):this.setAttribute(i,a),this._$Em=null}}_$AK(e,t){let s=this.constructor,i=s._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let a=s.getPropertyOptions(i),o=typeof a.converter=="function"?{fromAttribute:a.converter}:a.converter?.fromAttribute!==void 0?a.converter:vt;this._$Em=i;let l=o.fromAttribute(t,a.type);this[i]=l??this._$Ej?.get(i)??l,this._$Em=null}}requestUpdate(e,t,s,i=!1,a){if(e!==void 0){let o=this.constructor;if(i===!1&&(a=this[e]),s??=o.getPropertyOptions(e),!((s.hasChanged??Jt)(a,t)||s.useDefault&&s.reflect&&a===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:i,wrapped:a},o){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),a!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,a]of this._$Ep)this[i]=a;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,a]of s){let{wrapped:o}=a,l=this[i];o!==!0||this._$AL.has(i)||l===void 0||this.C(i,void 0,a,l)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};U.elementStyles=[],U.shadowRootOptions={mode:"open"},U[ue("elementProperties")]=new Map,U[ue("finalized")]=new Map,js?.({ReactiveElement:U}),(st.reactiveElementVersions??=[]).push("2.1.2");var At=globalThis,Xt=r=>r,it=At.trustedTypes,Yt=it?it.createPolicy("lit-html",{createHTML:r=>r}):void 0,rs="$lit$",V=`lit$${Math.random().toFixed(9).slice(2)}$`,ns="?"+V,Is=`<${ns}>`,X=document,ge=()=>X.createComment(""),me=r=>r===null||typeof r!="object"&&typeof r!="function",St=Array.isArray,Vs=r=>St(r)||typeof r?.[Symbol.iterator]=="function",kt=`[ 	
\f\r]`,fe=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Qt=/-->/g,es=/>/g,K=RegExp(`>|${kt}(?:([^\\s"'>=/]+)(${kt}*=${kt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ts=/'/g,ss=/"/g,as=/^(?:script|style|textarea|title)$/i,Mt=r=>(e,...t)=>({_$litType$:r,strings:e,values:t}),n=Mt(1),R=Mt(2),yi=Mt(3),O=Symbol.for("lit-noChange"),d=Symbol.for("lit-nothing"),is=new WeakMap,J=X.createTreeWalker(X,129);function os(r,e){if(!St(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return Yt!==void 0?Yt.createHTML(e):e}var Gs=(r,e)=>{let t=r.length-1,s=[],i,a=e===2?"<svg>":e===3?"<math>":"",o=fe;for(let l=0;l<t;l++){let u=r[l],b,f,w=-1,v=0;for(;v<u.length&&(o.lastIndex=v,f=o.exec(u),f!==null);)v=o.lastIndex,o===fe?f[1]==="!--"?o=Qt:f[1]!==void 0?o=es:f[2]!==void 0?(as.test(f[2])&&(i=RegExp("</"+f[2],"g")),o=K):f[3]!==void 0&&(o=K):o===K?f[0]===">"?(o=i??fe,w=-1):f[1]===void 0?w=-2:(w=o.lastIndex-f[2].length,b=f[1],o=f[3]===void 0?K:f[3]==='"'?ss:ts):o===ss||o===ts?o=K:o===Qt||o===es?o=fe:(o=K,i=void 0);let S=o===K&&r[l+1].startsWith("/>")?" ":"";a+=o===fe?u+Is:w>=0?(s.push(b),u.slice(0,w)+rs+u.slice(w)+V+S):u+V+(w===-2?l:S)}return[os(r,a+(r[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},be=class r{constructor({strings:e,_$litType$:t},s){let i;this.parts=[];let a=0,o=0,l=e.length-1,u=this.parts,[b,f]=Gs(e,t);if(this.el=r.createElement(b,s),J.currentNode=this.el.content,t===2||t===3){let w=this.el.content.firstChild;w.replaceWith(...w.childNodes)}for(;(i=J.nextNode())!==null&&u.length<l;){if(i.nodeType===1){if(i.hasAttributes())for(let w of i.getAttributeNames())if(w.endsWith(rs)){let v=f[o++],S=i.getAttribute(w).split(V),L=/([.?@])?(.*)/.exec(v);u.push({type:1,index:a,name:L[2],strings:S,ctor:L[1]==="."?yt:L[1]==="?"?zt:L[1]==="@"?_t:te}),i.removeAttribute(w)}else w.startsWith(V)&&(u.push({type:6,index:a}),i.removeAttribute(w));if(as.test(i.tagName)){let w=i.textContent.split(V),v=w.length-1;if(v>0){i.textContent=it?it.emptyScript:"";for(let S=0;S<v;S++)i.append(w[S],ge()),J.nextNode(),u.push({type:2,index:++a});i.append(w[v],ge())}}}else if(i.nodeType===8)if(i.data===ns)u.push({type:2,index:a});else{let w=-1;for(;(w=i.data.indexOf(V,w+1))!==-1;)u.push({type:7,index:a}),w+=V.length-1}a++}}static createElement(e,t){let s=X.createElement("template");return s.innerHTML=e,s}};function ee(r,e,t=r,s){if(e===O)return e;let i=s!==void 0?t._$Co?.[s]:t._$Cl,a=me(e)?void 0:e._$litDirective$;return i?.constructor!==a&&(i?._$AO?.(!1),a===void 0?i=void 0:(i=new a(r),i._$AT(r,t,s)),s!==void 0?(t._$Co??=[])[s]=i:t._$Cl=i),i!==void 0&&(e=ee(r,i._$AS(r,e.values),i,s)),e}var $t=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,i=(e?.creationScope??X).importNode(t,!0);J.currentNode=i;let a=J.nextNode(),o=0,l=0,u=s[0];for(;u!==void 0;){if(o===u.index){let b;u.type===2?b=new we(a,a.nextSibling,this,e):u.type===1?b=new u.ctor(a,u.name,u.strings,this,e):u.type===6&&(b=new Et(a,this,e)),this._$AV.push(b),u=s[++l]}o!==u?.index&&(a=J.nextNode(),o++)}return J.currentNode=X,i}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},we=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,i){this.type=2,this._$AH=d,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=ee(this,e,t),me(e)?e===d||e==null||e===""?(this._$AH!==d&&this._$AR(),this._$AH=d):e!==this._$AH&&e!==O&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Vs(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==d&&me(this._$AH)?this._$AA.nextSibling.data=e:this.T(X.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,i=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=be.createElement(os(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(t);else{let a=new $t(i,this),o=a.u(this.options);a.p(t),this.T(o),this._$AH=a}}_$AC(e){let t=is.get(e.strings);return t===void 0&&is.set(e.strings,t=new be(e)),t}k(e){St(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,i=0;for(let a of e)i===t.length?t.push(s=new r(this.O(ge()),this.O(ge()),this,this.options)):s=t[i],s._$AI(a),i++;i<t.length&&(this._$AR(s&&s._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Xt(e).nextSibling;Xt(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},te=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,i,a){this.type=1,this._$AH=d,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=a,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=d}_$AI(e,t=this,s,i){let a=this.strings,o=!1;if(a===void 0)e=ee(this,e,t,0),o=!me(e)||e!==this._$AH&&e!==O,o&&(this._$AH=e);else{let l=e,u,b;for(e=a[0],u=0;u<a.length-1;u++)b=ee(this,l[s+u],t,u),b===O&&(b=this._$AH[u]),o||=!me(b)||b!==this._$AH[u],b===d?e=d:e!==d&&(e+=(b??"")+a[u+1]),this._$AH[u]=b}o&&!i&&this.j(e)}j(e){e===d?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},yt=class extends te{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===d?void 0:e}},zt=class extends te{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==d)}},_t=class extends te{constructor(e,t,s,i,a){super(e,t,s,i,a),this.type=5}_$AI(e,t=this){if((e=ee(this,e,t,0)??d)===O)return;let s=this._$AH,i=e===d&&s!==d||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,a=e!==d&&(s===d||i);i&&this.element.removeEventListener(this.name,this,s),a&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Et=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){ee(this,e)}};var Fs=At.litHtmlPolyfillSupport;Fs?.(be,we),(At.litHtmlVersions??=[]).push("3.3.3");var ls=(r,e,t)=>{let s=t?.renderBefore??e,i=s._$litPart$;if(i===void 0){let a=t?.renderBefore??null;s._$litPart$=i=new we(e.insertBefore(ge(),a),a,void 0,t??{})}return i._$AI(r),i};var Tt=globalThis,p=class extends U{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=ls(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return O}};p._$litElement$=!0,p.finalized=!0,Tt.litElementHydrateSupport?.({LitElement:p});var qs=Tt.litElementPolyfillSupport;qs?.({LitElement:p});(Tt.litElementVersions??=[]).push("4.2.2");function c(r,e){customElements.get(r)||customElements.define(r,e)}var xe=class extends p{constructor(){super(),this.version=""}render(){return n`<b>next2</b><span>Werkzeug bereit${this.version?n` · ${this.version}`:""}</span>`}};xe.properties={version:{type:String}},xe.styles=h`
    :host { display: inline-flex; align-items: center; gap: 8px; font: 600 13px/1.2 Roboto, Arial, sans-serif; color: var(--primary-text-color, #e8eef7); }
    b { color: #2dd4bf; }
  `;c("sw-hallo",xe);var rt={dunkel:{grund:"#2a2427",blatt:"#3a3236",flaeche1:"rgba(28,24,28,.52)",flaeche2:"rgba(255,255,255,.09)",flaeche3:"rgba(255,255,255,.18)",linie:"rgba(255,255,255,.13)",linie2:"rgba(255,255,255,.22)",text:"#fbf8f4",leise:"#dcd5cd",leiser:"#c4bcb3"},hell:{grund:"#ddd3c7",blatt:"#f4eee7",flaeche1:"rgba(255,255,255,.5)",flaeche2:"rgba(255,255,255,.42)",flaeche3:"rgba(80,62,44,.17)",linie:"rgba(60,45,30,.13)",linie2:"rgba(60,45,30,.22)",text:"#211d1a",leise:"#4a4139",leiser:"#5c5249"}},ds={dunkel:{schatten:"rgba(0,0,0,.4)",kante:"rgba(255,255,255,.26)",rand:"rgba(255,255,255,.2)",glanz:"linear-gradient(155deg,rgba(255,255,255,.1),rgba(255,255,255,0) 45%)",scheibe:"rgba(255,255,255,.1)",taste:"linear-gradient(170deg,rgba(255,255,255,.3),rgba(255,255,255,.1))","taste-text":"#ffffff","taste-kante":"rgba(255,255,255,.4)",mulde:"rgba(255,255,255,.07)",schleier:"rgba(14,11,16,.42)",filter:"blur(20px) saturate(1.05)"},hell:{schatten:"rgba(70,50,30,.2)",kante:"rgba(255,255,255,.95)",rand:"rgba(255,255,255,.8)",glanz:"linear-gradient(155deg,rgba(255,255,255,.26),rgba(255,255,255,0) 45%)",scheibe:"rgba(255,255,255,.55)",taste:"linear-gradient(170deg,#ffffff,rgba(255,255,255,.62))","taste-text":"#211d1a","taste-kante":"#ffffff",mulde:"rgba(80,60,40,.08)",schleier:"rgba(255,250,244,.12)",filter:"blur(20px) saturate(1.05)"}},hs={dunkel:{akzent:"#2dd4bf",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c"},hell:{akzent:"#12877a",sonne:"#e8940c",gut:"#15925f",schlecht:"#dc3b32",info:"#2f6fe0",warnung:"#e2570d"}},Zs={haupt:"linear-gradient(#17897a,#0c665a)","haupt-rand":"#0c665a","haupt-schatten":"0 5px 12px rgba(10,90,78,.35), inset 0 1.5px 0 rgba(255,255,255,.4)"},ps={dunkel:{flaeche1:"#3a3236","glas-filter":"none"},hell:{flaeche1:"#f4eee7","glas-filter":"none"}},nt={dunkel:{akzent:"#2dd4bf","auf-akzent":"#042f2a",sonne:"#fbbf24",gut:"#34d399",schlecht:"#f87171",info:"#60a5fa",warnung:"#fb923c","auf-info":"#0b1220","auf-warnung":"#1a1200"},hell:{akzent:"#0b5e57","auf-akzent":"#ffffff",sonne:"#7a3a05",gut:"#03583f",schlecht:"#a81818",info:"#1a46b8",warnung:"#933109","auf-info":"#ffffff","auf-warnung":"#ffffff"}},Ct={st:"#6f97e8",ra:"#2dd4bf",pn:"#4ade80",be:"#5eead4",fh:"#fb923c",ww:"#f87171",en:"#facc15",gs:"#fbbf24",lu:"#67e8f9",rb:"#c4b5fd",wp:"#ef4444",ev:"#60a5fa",wx:"#38bdf8",ga:"#4ade80",sf:"#f43f5e",pl:"#06b6d4",bt:"#a78bfa",dt:"#e879f9",wa:"#94a3b8",sp:"#fde047",mu:"#84cc16",li:"#fde68a",ef:"#2dd4bf",abrechnung:"#34d399",saugroboter:"#c084fc",mk:"#f472b6"},at={familie:'Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif',anzeige:"700 40px/1.1",titel:"700 24px/1.2",abschnitt:"600 17px/1.3",text:"500 14px/1.45",klein:"500 12px/1.4",etikett:"700 10.5px/1.3"},Rt={1:"4px",2:"8px",3:"12px",4:"16px",6:"24px",8:"32px",12:"48px"},Lt={chip:"999px",knopf:"12px",karte:"22px",flaeche:"22px"},cs={dunkel:{ebene1:"0 4px 14px rgba(0,0,0,.25)",ebene2:"0 12px 30px rgba(0,0,0,.5)"},hell:{ebene1:"0 2px 8px rgba(15,23,42,.06)",ebene2:"0 12px 30px rgba(15,23,42,.14)"}},Nt={schnell:"120ms",normal:"220ms",ruhig:"600ms",kurve:"cubic-bezier(.2,.8,.2,1)"},Ht=(r,e)=>`--sw-${r}: var(--sw-thema-${r}, ${e});`,T=(r,e="")=>Object.entries(r).map(([t,s])=>Ht(e+t,s)).join(`
  `),Ks=Object.entries(at).filter(([r])=>r!=="familie").map(([r,e])=>Ht(`schrift-${r}`,`${e} var(--sw-schrift-familie)`)).join(`
  `),ot=`
:host {
  ${T(rt.dunkel)}
  ${T(nt.dunkel)}
  ${T(Ct,"modul-")}
  ${Ht("schrift-familie",at.familie)}
  ${Ks}
  ${T(Rt,"abstand-")}
  ${T(Lt,"rund-")}
  ${T(hs.dunkel,"fuell-")}
  ${T(ds.dunkel,"glas-")}
  ${T(Zs,"glas-")}
  ${T(cs.dunkel,"schatten-")}
  ${T(Nt,"zeit-")}
  color-scheme: dark;
}
:host([hell]) {
  ${T(rt.hell)}
  ${T(nt.hell)}
  ${T(hs.hell,"fuell-")}
  ${T(ds.hell,"glas-")}
  ${T(cs.hell,"schatten-")}
  color-scheme: light;
}
:host([glas="start"]) { --sw-glas-filter: none; }
:host([glas="dicht"]) {
  ${T(ps.dunkel)}
}
:host([glas="dicht"][hell]) {
  ${T(ps.hell)}
}
@media (prefers-reduced-motion: reduce) {
  :host { --sw-zeit-schnell: 0ms; --sw-zeit-normal: 0ms; --sw-zeit-ruhig: 0ms; }
}`,us=h`${B(ot)}`,fs=[...ot.matchAll(/(--sw-[a-z0-9-]+):/g)].map(r=>r[1]).filter((r,e,t)=>t.indexOf(r)===e);var ve=class extends p{constructor(){super(),this.hell=!1}render(){return n`<slot></slot>`}};ve.properties={hell:{type:Boolean,reflect:!0}},ve.styles=[us,h`
    :host { display: block; background: var(--sw-grund); color: var(--sw-text); font: var(--sw-schrift-text); }
  `];c("sw-wurzel",ve);var lt=class extends p{render(){let e=t=>n`<div class="feld"><i style="background:var(--sw-${t})"></i><b>${t}</b><small>--sw-${t}</small></div>`;return n`
      <div class="zwei">
        <div>
          <section><h2>Flächen und Text</h2><div class="reihe">${Object.keys(rt.dunkel).map(e)}</div></section>
          <section><h2>Bedeutung</h2><div class="reihe">${Object.keys(nt.dunkel).map(e)}</div></section>
          <section><h2>Module</h2><div class="reihe">${Object.keys(Ct).map(t=>n`<span class="modul" style="border-color:var(--sw-modul-${t})">${t}</span>`)}</div></section>
        </div>
        <div>
          <section class="schrift"><h2>Schrift</h2>${Object.keys(at).filter(t=>t!=="familie").map(t=>n`<div><code>${t}</code><span style="font:var(--sw-schrift-${t})${t==="etikett"?";letter-spacing:.12em;text-transform:uppercase":""}">${t==="anzeige"?"71 %":"Strom & Wärme"}</span></div>`)}</section>
          <section><h2>Abstände · Rundungen · Bewegung</h2>
            <div class="reihe" style="align-items:flex-end">${Object.keys(Rt).map(t=>n`<i class="ab" style="width:var(--sw-abstand-${t});height:var(--sw-abstand-${t})"></i>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3)">${Object.keys(Lt).map(t=>n`<div class="rund" style="border-radius:var(--sw-rund-${t})">${t}</div>`)}</div>
            <div class="reihe" style="margin-top:var(--sw-abstand-3);font:var(--sw-schrift-klein);color:var(--sw-leise)">${Object.entries(Nt).map(([t,s])=>t==="kurve"?d:n`<span>${t} ${s}</span>`)}</div>
          </section>
        </div>
      </div>`}};lt.styles=h`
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
  `;c("sw-token-tafel",lt);var dt=class extends p{render(){return n`<slot></slot>`}};dt.styles=h`:host { display: block; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }`;c("sw-etikett",dt);var se=r=>r&&r!=="neutral"?`var(--sw-${r})`:"var(--sw-leise)",j=r=>r&&r!=="neutral"?`var(--sw-fuell-${r})`:"var(--sw-leise)",k=h`
  :focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
`,C=B(`background: var(--sw-glas-glanz), var(--sw-flaeche1); -webkit-backdrop-filter: var(--sw-glas-filter); backdrop-filter: var(--sw-glas-filter);
  border: 1px solid var(--sw-glas-rand); box-shadow: 0 14px 32px var(--sw-glas-schatten), inset 0 1.5px 0 var(--sw-glas-kante);`),E=B("background: var(--sw-glas-taste); color: var(--sw-glas-taste-text); border: 1px solid var(--sw-glas-rand); box-shadow: 0 4px 10px var(--sw-glas-schatten), inset 0 1px 0 var(--sw-glas-taste-kante);"),ht=B("background: var(--sw-glas-haupt); color: #fff; border: 1px solid var(--sw-glas-haupt-rand); box-shadow: var(--sw-glas-haupt-schatten);"),gs=B("background: var(--sw-glas-mulde); border: 1px solid var(--sw-glas-rand); box-shadow: inset 0 2px 5px var(--sw-glas-schatten);"),G=B("background: var(--sw-glas-glanz), var(--sw-blatt); border: 1px solid var(--sw-glas-rand); box-shadow: var(--sw-schatten-ebene2), inset 0 1.5px 0 var(--sw-glas-kante);");function x(r,e,t={}){r.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}var ke=class extends p{constructor(){super(),this.art="neutral",this.punkt=!1}updated(){this.style.setProperty("--c",se(this.art))}render(){return n`${this.punkt?n`<i></i>`:""}<slot></slot>`}};ke.properties={art:{type:String,reflect:!0},punkt:{type:Boolean}},ke.styles=h`
    :host { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: var(--sw-rund-chip);
      font: var(--sw-schrift-klein); font-weight: 600; white-space: nowrap; color: color-mix(in srgb, var(--c) 65%, var(--sw-text)); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
      background: color-mix(in srgb, var(--c) 14%, transparent); box-sizing: border-box; }
    :host([art="neutral"]), :host(:not([art])) { color: var(--sw-text); border-color: var(--sw-linie2); background: transparent; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
    :host([art="neutral"]) i, :host(:not([art])) i { background: var(--sw-leise); }
  `;c("sw-chip",ke);var ms={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},bs=r=>(...e)=>({_$litDirective$:r,values:e}),pt=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,s){this._$Ct=e,this._$AM=t,this._$Ci=s}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var $e=class extends pt{constructor(e){if(super(e),this.it=d,e.type!==ms.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===d||e==null)return this._t=void 0,this.it=e;if(e===O)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};$e.directiveName="unsafeHTML",$e.resultType=1;var P=bs($e);var Dt=null;function ws(r,e){if(!Dt){let t=customElements.get("fenster-heizung-panel");if(!t)return"";Dt=Object.create(t.prototype)}try{return Dt._gx(r,e)||""}catch{return""}}var ye=class extends p{constructor(){super(),this.name="",this.groesse=24}render(){let e=ws(this.name,this.groesse);return e?n`${P(e)}`:n`<span style="width:${this.groesse}px;height:${this.groesse}px"></span>${d}`}};ye.properties={name:{type:String},groesse:{type:Number}},ye.styles=h`:host { display: inline-grid; place-items: center; flex: none; line-height: 0; } svg { display: block; }`;c("sw-symbol",ye);var ze=class extends p{constructor(){super(),this.art="normal",this.gesperrt=!1,this.symbol="",this.klein=!1}_klick(e){this.gesperrt&&(e.stopPropagation(),e.preventDefault())}render(){return n`<button part="knopf" ?disabled=${this.gesperrt} aria-disabled=${this.gesperrt?"true":"false"} @click=${this._klick}>${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${this.klein?16:20}></sw-symbol>`:d}<slot></slot></button>`}};ze.properties={art:{type:String,reflect:!0},gesperrt:{type:Boolean,reflect:!0},symbol:{type:String},klein:{type:Boolean,reflect:!0}},ze.styles=[k,h`
    :host { display: inline-flex; }
    button { display: inline-flex; align-items: center; gap: var(--sw-abstand-2); height: 36px; padding: 0 16px; border-radius: var(--sw-rund-knopf);
      font: var(--sw-schrift-text); font-weight: 600; cursor: pointer; ${E}
      transition: background var(--sw-zeit-schnell) var(--sw-zeit-kurve), transform var(--sw-zeit-schnell); }
    button:hover { filter: brightness(1.06); }
    button:active { transform: scale(.98); }
    :host([klein]) button { height: 28px; padding: 0 12px; font: var(--sw-schrift-klein); font-weight: 600; }
    :host([art="haupt"]) button { ${ht} }
    :host([art="leise"]) button { background: transparent; box-shadow: none; border-color: transparent; color: var(--sw-text); }
    :host([art="gefahr"]) button { color: var(--sw-schlecht); border-color: color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: transparent; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; transform: none; }
  `];c("sw-knopf",ze);var _e=class extends p{constructor(){super(),this.optionen=[],this.wert="",this.beschriftung=""}_setze(e){e!==this.wert&&(this.wert=e,x(this,"sw-wechsel",{wert:e}))}_taste(e){let t=this.optionen.findIndex(a=>a.wert===this.wert),s=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(!s||!this.optionen.length)return;e.preventDefault();let i=this.optionen[(t+s+this.optionen.length)%this.optionen.length];this._setze(i.wert),this.updateComplete.then(()=>this.renderRoot.querySelector('[aria-checked="true"]')?.focus())}render(){return n`<div role="radiogroup" aria-label=${this.beschriftung||"Auswahl"} @keydown=${this._taste}>${this.optionen.map(e=>n`
      <button role="radio" aria-checked=${e.wert===this.wert?"true":"false"} tabindex=${e.wert===this.wert?0:-1} @click=${()=>this._setze(e.wert)}>${e.text}</button>`)}</div>`}};_e.properties={optionen:{type:Array},wert:{type:String,reflect:!0},beschriftung:{type:String}},_e.styles=[k,h`
    :host { display: inline-flex; }
    div { display: flex; ${gs} border-radius: var(--sw-rund-knopf); padding: 3px; gap: 2px; }
    button { border: 0; background: none; color: var(--sw-leise); font: var(--sw-schrift-text); font-weight: 600; padding: 6px 14px; border-radius: 9px; cursor: pointer;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    button[aria-checked="true"] { ${E} }
  `];c("sw-umschalter",_e);var Ee=class extends p{constructor(){super(),this.an=!1,this.gesperrt=!1,this.beschriftung=""}_um(){this.gesperrt||(this.an=!this.an,x(this,"sw-wechsel",{an:this.an}))}render(){return n`<button role="switch" aria-checked=${this.an?"true":"false"} aria-label=${this.beschriftung||"Schalter"} ?disabled=${this.gesperrt} @click=${this._um}></button>`}};Ee.properties={an:{type:Boolean,reflect:!0},gesperrt:{type:Boolean,reflect:!0},beschriftung:{type:String}},Ee.styles=[k,h`
    :host { display: inline-flex; }
    button { width: 46px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; cursor: pointer; background: var(--sw-flaeche3); box-shadow: inset 0 2px 4px var(--sw-glas-schatten);
      transition: background var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    button::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 2px 5px rgba(40,25,10,.4);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), background var(--sw-zeit-normal); }
    :host([an]) button { background: var(--sw-glas-haupt); }
    :host([an]) button::after { transform: translateX(18px); background: #fff; }
    :host([gesperrt]) button { opacity: .45; cursor: not-allowed; }
  `];c("sw-schalter",Ee);var Ae=class extends p{constructor(){super(),this.titel="",this.symbol="",this.wert="",this.einheit="",this.art="neutral",this.zustand="normal",this.hinweis="",this.aktion="",this.unter=""}_aktion(){x(this,"sw-aktion",{titel:this.titel,zustand:this.zustand})}_kopf(){return n`<div class="h">${this.symbol?n`<sw-symbol name=${this.symbol} groesse="26"></sw-symbol>`:d}<span>${this.titel}</span></div>`}render(){let e=this.zustand;return e==="laedt"?n`<div class="k" aria-busy="true" aria-label=${`${this.titel} lädt`}><div class="h"><span class="sk" style="width:26px;height:26px;border-radius:50%"></span><span class="sk" style="width:90px;height:12px"></span></div>
        <span class="sk" style="width:110px;height:28px;margin-top:4px"></span><span class="sk" style="width:100%;height:22px;margin-top:auto"></span></div>`:e==="fehler"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="w" style="color:var(--sw-leise)">—</div>
        <div class="f">${this.hinweis||"Kein Wert"}</div>${this.aktion?n`<sw-knopf klein @click=${this._aktion}>${this.aktion}</sw-knopf>`:d}</div>`:e==="leer"?n`<div class="k" role="group" aria-label=${this.titel}>${this._kopf()}<div class="l">${this.hinweis||"Noch nicht eingerichtet."}</div>
        ${this.aktion?n`<sw-knopf art="haupt" klein @click=${this._aktion}>＋ ${this.aktion}</sw-knopf>`:d}</div>`:n`<div class="k" role="group" aria-label=${`${this.titel}: ${this.wert} ${this.einheit}`}>${this._kopf()}
      <div class="w" style="color:${this.art==="neutral"?"var(--sw-text)":se(this.art)}">${this.wert}${this.einheit?n`<small>${this.einheit}</small>`:d}</div>
      ${this.unter?n`<div class="u">${this.unter}</div>`:d}<slot name="verlauf"></slot></div>`}};Ae.properties={titel:{type:String},symbol:{type:String},wert:{type:String},einheit:{type:String},art:{type:String},zustand:{type:String,reflect:!0},hinweis:{type:String},aktion:{type:String},unter:{type:String}},Ae.styles=h`
    :host { display: block; }
    .k { ${C} border-radius: var(--sw-rund-karte); padding: 14px 16px;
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
  `;c("sw-kennzahl",Ae);var Se=class extends p{constructor(){super(),this.symbol="",this.titel="",this.unter="",this.wert="",this.oeffnen=!1}_los(){this.oeffnen&&x(this,"sw-oeffnen",{titel:this.titel})}_taste(e){this.oeffnen&&(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),this._los())}render(){return n`<div class="z" role=${this.oeffnen?"button":"listitem"} tabindex=${this.oeffnen?0:-1} @click=${this._los} @keydown=${this._taste}>
      ${this.symbol?n`<sw-symbol name=${this.symbol} groesse="30"></sw-symbol>`:d}
      <div class="t"><b>${this.titel}</b>${this.unter?n`<small>${this.unter}</small>`:d}</div>
      ${this.wert?n`<span class="w">${this.wert}</span>`:d}<slot name="ende"></slot>${this.oeffnen?n`<span class="p" aria-hidden="true">›</span>`:d}</div>`}};Se.properties={symbol:{type:String},titel:{type:String},unter:{type:String},wert:{type:String},oeffnen:{type:Boolean,reflect:!0}},Se.styles=[k,h`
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
  `];c("sw-zeile",Se);var Me=class extends p{constructor(){super(),this.titel=""}render(){return n`${this.titel?n`<div class="e">${this.titel}</div>`:d}<div role="list"><slot></slot></div>`}};Me.properties={titel:{type:String}},Me.styles=h`
    :host { display: block; ${C} border-radius: var(--sw-rund-karte); padding: 12px 16px 4px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 0 4px; }
    ::slotted(sw-zeile:not(:last-child)) { border-bottom: 1px solid var(--sw-linie); }
  `;c("sw-liste",Me);var Te=class extends p{constructor(){super(),this.wert=0,this.art="akzent",this.groesse=80,this.text="",this.symbol="",this.beschriftung=""}render(){let e=this.groesse,t=Math.max(4,Math.round(e*.11)),s=(e-t)/2,i=2*Math.PI*s,a=Math.max(0,Math.min(100,Number(this.wert)||0)),o=i*a/100;return n`<svg width=${e} height=${e} viewBox="0 0 ${e} ${e}" role="img" aria-label=${this.beschriftung||`${Math.round(a)} %`}>
        ${R`<circle cx=${e/2} cy=${e/2} r=${s} fill="none" stroke="var(--sw-flaeche3)" stroke-width=${t}></circle>
        <circle class="v" cx=${e/2} cy=${e/2} r=${s} fill="none" stroke=${j(this.art)} stroke-width=${t} stroke-linecap="round" stroke-dasharray="${o} ${i}"></circle>`}
      </svg><div class="m" style="font-size:${Math.round(e*.24)}px">${this.symbol?n`<sw-symbol name=${this.symbol} groesse=${Math.round(e*.5)}></sw-symbol>`:this.text||d}</div>`}};Te.properties={wert:{type:Number},art:{type:String},groesse:{type:Number},text:{type:String},symbol:{type:String},beschriftung:{type:String}},Te.styles=h`
    :host { display: inline-grid; place-items: center; position: relative; flex: none; }
    svg { display: block; transform: rotate(-90deg); }
    .m { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-variant-numeric: tabular-nums; }
    circle.v { transition: stroke-dasharray var(--sw-zeit-ruhig) var(--sw-zeit-kurve); }
  `;c("sw-ring",Te);var Ce=class extends p{constructor(){super(),this.zustand="leer",this.symbol="",this.titel="",this.text="",this.aktion=""}render(){let e=this.zustand;return n`<div class="b" role=${e==="fehler"?"alert":"status"} aria-busy=${e==="laedt"?"true":"false"}>
      ${e==="laedt"?n`<span class="dreh" aria-hidden="true"></span>`:this.symbol?n`<sw-symbol name=${this.symbol} groesse="48"></sw-symbol>`:d}
      <b>${this.titel||(e==="laedt"?"Lädt …":e==="fehler"?"Das hat nicht geklappt":"Noch leer")}</b>
      ${this.text?n`<p>${this.text}</p>`:d}
      ${this.aktion&&e!=="laedt"?n`<sw-knopf art=${e==="leer"?"haupt":"normal"} @click=${()=>x(this,"sw-aktion",{zustand:e})}>${this.aktion}</sw-knopf>`:d}</div>`}};Ce.properties={zustand:{type:String,reflect:!0},symbol:{type:String},titel:{type:String},text:{type:String},aktion:{type:String}},Ce.styles=h`
    :host { display: block; }
    .b { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 28px 20px; border-radius: var(--sw-rund-karte);
      border: 1px dashed var(--sw-linie2); background: var(--sw-glas-mulde); }
    :host([zustand="fehler"]) .b { border: 1px solid color-mix(in srgb, var(--sw-schlecht) 45%, transparent); background: color-mix(in srgb, var(--sw-schlecht) 6%, var(--sw-flaeche1)); }
    b { font: var(--sw-schrift-abschnitt); }
    p { margin: 0; font: var(--sw-schrift-text); color: var(--sw-leise); max-width: 420px; }
    .dreh { width: 34px; height: 34px; border-radius: 50%; border: 3px solid var(--sw-flaeche3); border-top-color: var(--sw-akzent); animation: d 0.9s linear infinite; }
    @keyframes d { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dreh { animation: none; } }
  `;c("sw-bereich",Ce);function vs(r){if(!(r>0))return 1;let e=Math.pow(10,Math.floor(Math.log10(r))),t=r/e;return(t<=1?1:t<=2?2:t<=2.5?2.5:t<=5?5:10)*e}var xs=(r,e)=>r.toLocaleString("de-DE",{minimumFractionDigits:0,maximumFractionDigits:e}),Re=class extends p{constructor(){super(),this.typ="balken",this.beschriftungen=[],this.reihen=[],this.gestapelt=!1,this.einheit="",this.hoehe=200,this.dezimal=1,this.auswahl=-1,this.titel="",this._b=600}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(e=>{let t=Math.round(e[0].contentRect.width);t>0&&t!==this._b&&(this._b=t)}),this._ro.observe(this)}disconnectedCallback(){this._ro?.disconnect(),super.disconnectedCallback()}willUpdate(e){e.has("beschriftungen")&&this.auswahl>=this.beschriftungen.length&&(this.auswahl=-1)}_waehle(e){let t=this.beschriftungen.length,s=e<0||e>=t?-1:e;s!==this.auswahl&&(this.auswahl=s,x(this,"sw-auswahl",{index:s}))}_taste(e){let t=this.beschriftungen.length;if(t)if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();let s=e.key==="ArrowRight"?1:-1;this._waehle(this.auswahl<0?s>0?0:t-1:Math.max(0,Math.min(t-1,this.auswahl+s)))}else e.key==="Escape"&&this._waehle(-1)}render(){let e=this.beschriftungen.length,t=this.reihen||[],s=38,i=Math.max(120,this._b-s),a=this.hoehe,o=8,l=g=>t.reduce((m,y)=>m+Math.max(0,y.werte[g]??0),0),u=this.gestapelt?Math.max(0,...Array.from({length:e},(g,m)=>l(m))):Math.max(0,...t.flatMap(g=>g.werte.map(m=>m??0))),b=vs(u),f=g=>o+(a-o)*(1-g/b),w=e?i/e:i,v=[];for(let g of[0,.5,1])v.push(R`<line x1="0" x2=${i} y1=${f(b*g)} y2=${f(b*g)} stroke="var(--sw-linie)" stroke-width="1"></line>`);if(this.typ==="balken"){let g=this.gestapelt?1:Math.max(1,t.length),m=Math.max(2,w*.62/g);for(let y=0;y<e;y++){let z=0;t.forEach((_,A)=>{let N=Math.max(0,_.werte[y]??0);if(!N)return;let q=y*w+(w-m*g)/2+(this.gestapelt?0:A*m),Xe=this.gestapelt?f(z+N):f(N),Z=(this.gestapelt?f(z):f(0))-Xe;z+=this.gestapelt?N:0,v.push(R`<rect x=${q} y=${Xe} width=${m-(this.gestapelt?0:1)} height=${Math.max(0,Z)} rx=${Math.min(4,m/3)} fill=${j(_.art)} opacity=${this.auswahl>=0&&this.auswahl!==y?.45:1}></rect>`)})}}else t.forEach((g,m)=>{let y="",z=!1;if(g.werte.forEach((_,A)=>{if(_==null){z=!1;return}y+=`${z?"L":"M"}${(A+.5)*w},${f(_)} `,z=!0}),m===0&&t.length===1&&y){let _=g.werte.map((A,N)=>A==null?null:[(N+.5)*w,f(A)]).filter(Boolean);_.length>1&&v.push(R`<path d="M${_[0][0]},${f(0)} ${_.map(A=>`L${A[0]},${A[1]}`).join(" ")} L${_[_.length-1][0]},${f(0)} Z" fill=${j(g.art)} opacity="0.14"></path>`)}v.push(R`<path d=${y} fill="none" stroke=${j(g.art)} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>`),this.auswahl>=0&&g.werte[this.auswahl]!=null&&v.push(R`<circle cx=${(this.auswahl+.5)*w} cy=${f(g.werte[this.auswahl])} r="5" fill=${j(g.art)} stroke="var(--sw-flaeche1)" stroke-width="2"></circle>`)});this.auswahl>=0&&v.push(R`<line x1=${(this.auswahl+.5)*w} x2=${(this.auswahl+.5)*w} y1=${o} y2=${a} stroke="var(--sw-text)" stroke-opacity=".35"></line>`);for(let g=0;g<e;g++)v.push(R`<rect class="f" x=${g*w} y="0" width=${w} height=${a} @click=${()=>this._waehle(g===this.auswahl?-1:g)} @pointerenter=${m=>{m.pointerType==="mouse"&&this._waehle(g)}}></rect>`);let S=Math.max(1,Math.ceil(e/7)),L=this.beschriftungen.map((g,m)=>[g,m]).filter(([,g])=>g%S===0||g===e-1),D=this.auswahl,pe=s+(D+.5)*w,Je=Math.min(Math.max(pe,80),this._b-80);return n`
      ${t.length>1?n`<div class="leg">${t.map(g=>n`<span><i style="background:${j(g.art)}"></i>${g.name}</span>`)}</div>`:d}
      <div class="d" tabindex="0" role="img" aria-label=${this.titel||"Diagramm"} @keydown=${this._taste} @pointerleave=${g=>{g.pointerType==="mouse"&&this._waehle(-1)}}>
        ${[0,.5,1].map(g=>n`<span class="y" style="top:${f(b*g)}px">${xs(b*g,b<10?1:0)}</span>`)}
        <svg width=${this._b} height=${a} viewBox="${-s} 0 ${this._b} ${a}">${v}</svg>
        ${D>=0?n`<div class="tip" style="left:${Je}px" role="status"><b>${this.beschriftungen[D]}</b>${t.map(g=>n`<div><i style="background:${j(g.art)}"></i>${g.name}: ${g.werte[D]==null?"–":`${xs(g.werte[D],this.dezimal)} ${this.einheit}`}</div>`)}</div>`:d}
      </div>
      <div class="x">${L.map(([g,m])=>n`<span style="left:${s+(m+.5)*w}px">${g}</span>`)}</div>`}};Re.properties={typ:{type:String},beschriftungen:{type:Array},reihen:{type:Array},gestapelt:{type:Boolean},einheit:{type:String},hoehe:{type:Number},dezimal:{type:Number},auswahl:{type:Number},titel:{type:String},_b:{state:!0}},Re.styles=[k,h`
    :host { display: block; min-width: 0; contain: inline-size; }
    .d { position: relative; outline-offset: 4px; border-radius: 8px; }
    svg { display: block; overflow: visible; }
    .y { position: absolute; left: 0; font: var(--sw-schrift-klein); color: var(--sw-leiser); transform: translateY(-50%); }
    .x { position: relative; height: 16px; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 6px; }
    .x span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .tip { position: absolute; top: 4px; transform: translateX(-50%); background: var(--sw-blatt); border: 1px solid var(--sw-linie2); border-radius: 10px;
      padding: 8px 10px; font: var(--sw-schrift-klein); white-space: nowrap; box-shadow: var(--sw-schatten-ebene2); pointer-events: none; z-index: 2; }
    .tip b { display: block; margin-bottom: 2px; }
    .tip i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
    .leg { display: flex; gap: 14px; flex-wrap: wrap; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-bottom: 8px; }
    .leg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
    rect.f { fill: transparent; cursor: pointer; }
  `];c("sw-diagramm",Re);var Js='button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';function Xs(r){let e=[],t=s=>{let i=s instanceof HTMLSlotElement?s.assignedElements({flatten:!0}):Array.from(s.children);for(let a of i){let o=a;o.matches?.(Js)&&!o.hasAttribute("inert")&&o.offsetParent!==null&&e.push(o),o.shadowRoot&&t(o.shadowRoot),t(o)}};return t(r),[...new Set(e)]}var Le=class extends p{constructor(){super();this._vorher=null;this._mq=window.matchMedia("(max-width: 640px)");this._mqH=()=>{this._schmal=this._mq.matches};this._start=-1;this._taste=t=>{if(!this.offen)return;if(t.key==="Escape"){t.stopPropagation(),t.preventDefault(),this.schliessen();return}if(t.key!=="Tab")return;let s=Xs(this.renderRoot);if(!s.length)return;let i=document.activeElement;for(;i&&i.shadowRoot?.activeElement;)i=i.shadowRoot.activeElement;let a=s.indexOf(i);t.preventDefault(),s[(a+(t.shiftKey?-1:1)+s.length)%s.length].focus()};this.offen=!1,this.titel="",this.unten=!1,this.breite=470,this._schmal=!1,this._zug=0}connectedCallback(){super.connectedCallback(),this._mq.addEventListener("change",this._mqH),this._mqH(),document.addEventListener("keydown",this._taste,!0)}disconnectedCallback(){this._mq.removeEventListener("change",this._mqH),document.removeEventListener("keydown",this._taste,!0),super.disconnectedCallback()}updated(t){if(t.has("offen"))if(this.offen){let s=document.activeElement;for(;s&&s.shadowRoot?.activeElement;)s=s.shadowRoot.activeElement;this._vorher=s||null,requestAnimationFrame(()=>this.renderRoot.querySelector(".b")?.focus({preventScroll:!0}))}else t.get("offen")===!0&&(this._zug=0,this._vorher?.focus?.())}schliessen(){this.offen&&(this.offen=!1,x(this,"sw-schliessen"))}_ab(t){this._start=t.clientY,t.target.setPointerCapture?.(t.pointerId)}_zieh(t){this._start>=0&&(this._zug=Math.max(0,t.clientY-this._start))}_los(){this._start<0||(this._start=-1,this._zug>80?this.schliessen():this._zug=0)}render(){let t=this.unten||this._schmal;return n`<div class="hg" @click=${()=>this.schliessen()}></div>
      <div class="b ${t?"unten":"seite"}" tabindex="-1" role="dialog" aria-modal="true" aria-label=${this.titel||"Blatt"} style="--breite:${this.breite}px;--zug:${this._zug}px">
        ${t?n`<div class="griff" aria-hidden="true" @pointerdown=${this._ab} @pointermove=${this._zieh} @pointerup=${this._los} @pointercancel=${this._los}></div>`:d}
        <div class="k"><slot name="symbol"></slot><b>${this.titel}</b><button class="x" aria-label="Schließen" @click=${()=>this.schliessen()}>✕</button></div>
        <div class="i"><slot></slot></div><div class="f"><slot name="fuss"></slot></div></div>`}};Le.properties={offen:{type:Boolean,reflect:!0},titel:{type:String},unten:{type:Boolean,reflect:!0},breite:{type:Number},_schmal:{state:!0},_zug:{state:!0}},Le.styles=[k,h`
    :host { position: fixed; inset: 0; z-index: 50; pointer-events: none; visibility: hidden; transition: visibility 0s linear var(--sw-zeit-normal); }
    :host([offen]) { pointer-events: auto; visibility: visible; transition: none; }
    .hg { position: absolute; inset: 0; background: rgba(34,24,16,.5); opacity: 0; transition: opacity var(--sw-zeit-normal) var(--sw-zeit-kurve); }
    :host([offen]) .hg { opacity: 1; }
    .b { position: absolute; display: flex; flex-direction: column; ${G} color: var(--sw-text);
      transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve); font: var(--sw-schrift-text); }
    .b.seite { top: 0; right: 0; bottom: 0; width: min(var(--breite), 100vw); border-left: 1px solid var(--sw-linie2); transform: translateX(100%); }
    .b.unten { left: 0; right: 0; bottom: 0; max-height: 88vh; border-radius: 26px 26px 0 0; border-top: 1px solid var(--sw-linie2); transform: translateY(100%); }
    :host([offen]) .b.seite { transform: translateX(0); }
    :host([offen]) .b.unten { transform: translateY(var(--zug, 0px)); }
    .griff { width: 40px; height: 5px; border-radius: 3px; background: var(--sw-linie2); margin: 10px auto 2px; flex: none; touch-action: none; cursor: grab; }
    .k { display: flex; align-items: center; gap: 10px; padding: 16px 18px 12px; }
    .k b { flex: 1; font: var(--sw-schrift-abschnitt); }
    .x { width: 36px; height: 36px; border-radius: 50%; ${E} font-size: 18px; cursor: pointer; }
    .i { flex: 1; overflow: auto; padding: 0 18px 18px; overscroll-behavior: contain; }
    .f:empty { display: none; }
    .b:focus { outline: none; }
  `];c("sw-blatt",Le);var Ne=class extends p{constructor(){super(),this.anzahl=0,this.laeuft=!1}render(){let e=this.anzahl;return n`<div class="l" role="region" aria-label="Ungespeicherte Änderungen"><i></i><span>${e===1?"1 Änderung":`${e} Änderungen`}<span class="lang"> nicht gespeichert</span></span>
      <sw-knopf art="leise" klein @click=${()=>x(this,"sw-verwerfen")}>Verwerfen</sw-knopf>
      <sw-knopf art="haupt" klein ?gesperrt=${this.laeuft} @click=${()=>x(this,"sw-speichern")}>${this.laeuft?"Speichert …":"Speichern"}</sw-knopf></div>`}};Ne.properties={anzahl:{type:Number,reflect:!0},laeuft:{type:Boolean}},Ne.styles=h`
    :host { display: block; }
    :host([anzahl="0"]), :host(:not([anzahl])) { display: none; }
    .l { display: flex; align-items: center; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--sw-linie2); background: var(--sw-blatt); font: var(--sw-schrift-text); font-weight: 600; }
    i { width: 8px; height: 8px; border-radius: 50%; background: var(--sw-sonne); flex: none; }
    span { flex: 1; }
    .lang { flex: none; }
    @media (max-width: 640px) { .lang { display: none; } }
  `;c("sw-speichern-leiste",Ne);var He=class extends p{constructor(){super();this._t=0;this._text="",this._art="gut",this._rg=null,this._sichtbar=!1}zeige(t,s={}){this._text=t,this._art=s.art||"gut",this._rg=s.rueckgaengig||null,this._sichtbar=!0,clearTimeout(this._t),this._t=window.setTimeout(()=>{this._sichtbar=!1},s.dauer??4e3)}_zurueck(){let t=this._rg;this._sichtbar=!1,clearTimeout(this._t),t?.()}render(){let t=this._art==="schlecht"?"!":this._art==="info"?"i":"✓";return n`<div class="r ${this._sichtbar?"an":""}" role="status" aria-live="polite" ?inert=${!this._sichtbar}>
      <b class="z" style="color:var(--sw-${this._art==="info"?"info":this._art})">${t}</b><span>${this._text}</span>
      ${this._rg?n`<button @click=${this._zurueck}>Rückgängig</button>`:d}</div>`}};He.properties={_text:{state:!0},_art:{state:!0},_rg:{state:!0},_sichtbar:{state:!0}},He.styles=[k,h`
    :host { position: fixed; left: 0; right: 0; bottom: 16px; display: flex; justify-content: center; z-index: 60; pointer-events: none; }
    @media (min-width: 900px) { :host { justify-content: flex-end; right: 20px; bottom: 20px; } }
    .r { display: flex; align-items: center; gap: 12px; min-width: 240px; max-width: min(92vw, 420px); padding: 10px 12px 10px 14px; border-radius: 14px;
      ${G} font: var(--sw-schrift-text); font-weight: 600;
      color: var(--sw-text); transform: translateY(20px); opacity: 0; transition: transform var(--sw-zeit-normal) var(--sw-zeit-kurve), opacity var(--sw-zeit-normal); pointer-events: auto; }
    .r.an { transform: none; opacity: 1; }
    .z { font-weight: 800; }
    span { flex: 1; }
    button { border: 0; background: none; color: var(--sw-akzent); font: inherit; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  `];c("sw-rueckmeldung",He);function Pt(r,e={},t=null){let s=(t instanceof ShadowRoot?t:null)||t?.closest?.("sw-wurzel")||document.querySelector("sw-wurzel")||document.body,i=s.querySelector(":scope > sw-rueckmeldung");return i||(i=document.createElement("sw-rueckmeldung"),s.append(i)),i.zeige(r,e),i}var ct=class extends p{render(){let e=n`<svg slot="verlauf" height="30" viewBox="0 0 200 30" width="100%" preserveAspectRatio="none"><path d="M0 28 C30 27 50 22 70 16 S110 4 130 6 160 14 200 20" fill="none" stroke="var(--sw-sonne)" stroke-width="2.5"/></svg>`;return n`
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
      <div class="r">${["house","pvRoof","battery","grid","car","washer","thermostat","windowOpen","flow","weather","bell","tune"].map(t=>n`<sw-symbol name=${t} groesse="36"></sw-symbol>`)}</div>`}};ct.styles=h`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    sw-etikett { margin: var(--sw-abstand-6) 0 var(--sw-abstand-3); }
    sw-etikett:first-child { margin-top: 0; }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-3); align-items: center; }
    .cap { font: var(--sw-schrift-klein); color: var(--sw-leiser); margin-top: var(--sw-abstand-2); }
  `;c("sw-bausteine-tafel",ct);var Ys=Array.from({length:19},(r,e)=>`${e+1}.`),Qs=[4.1,3.2,9.8,5.1,3.6,10.2,7.5,8.1,6.9,7.4,5,8.8,9.3,7.9,6.1,5.4,4.2,6.6,9.8],ei=[1.2,.8,1.6,.9,.7,1.9,1.3,1.8,.9,1.1,1.6,1.2,1.9,1.5,.9,.8,.7,1.3,1.6],ti=[2.1,2.9,3.6,3,2.2,3.9,2.5,3.8,1.9,2.3,1.4,2.6,2.9,2.2,3.1,4.4,3.3,2.1,.4],ut=class extends p{render(){return n`
      <div class="g">
        <div class="k"><sw-etikett>Verbrauch je Tag – woher</sw-etikett>
          <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" titel="Verbrauch je Tag" auswahl="18" .beschriftungen=${Ys}
            .reihen=${[{name:"Sonne",art:"sonne",werte:Qs},{name:"Akku",art:"gut",werte:ei},{name:"Netz",art:"schlecht",werte:ti}]}></sw-diagramm></div>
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
      </div>`}};ut.styles=h`
    :host { display: block; padding: var(--sw-abstand-6); }
    .g { display: grid; grid-template-columns: 1.6fr 1fr; gap: var(--sw-abstand-4); }
    .k { min-width: 0; ${C} border-radius: var(--sw-rund-karte); padding: 16px 18px; }
    sw-etikett { margin-bottom: var(--sw-abstand-3); }
    .r { display: flex; flex-wrap: wrap; gap: var(--sw-abstand-6); align-items: center; }
    .g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sw-abstand-4); margin-top: var(--sw-abstand-4); }
    @media (max-width: 700px) { .g, .g3 { grid-template-columns: minmax(0, 1fr); } .r { flex-wrap: wrap; gap: var(--sw-abstand-4); } }
  `;c("sw-bausteine-tafel2",ut);var ks={warnung:"shield",laden:"car",abfahrt:"car",akku:"battery",sonne:"sun",preis:"price",wetter:"weather",geraet:"washer",rollladen:"shutter"},si={warnung:"schlecht",laden:"info",abfahrt:"info",akku:"gut",sonne:"sonne",preis:"akzent",wetter:"info",geraet:"warnung",rollladen:"leise"},F=r=>new Date(r).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}),$=r=>r?new Date(r).getTime():NaN,$s=r=>r.wichtig?"var(--sw-schlecht)":`var(--sw-${si[r.art]||"akzent"})`,ie=52,ys=[{id:"warn",name:"Warnung",symbol:"shield",arten:["warnung"]},{id:"sonne",name:"Sonne",symbol:"sun",arten:["sonne"]},{id:"akku",name:"Akku",symbol:"battery",arten:["akku"]},{id:"auto",name:"Auto",symbol:"car",arten:["laden","abfahrt"]},{id:"geraet",name:"Geräte",symbol:"washer",arten:["geraet"]},{id:"preis",name:"Strompreis",symbol:"price",arten:["preis"]},{id:"wetter",name:"Wetter",symbol:"weather",arten:["wetter"]},{id:"roll",name:"Rollläden",symbol:"shutter",arten:["rollladen"]},{id:"sonst",name:"Weiteres",symbol:"schedule",arten:[]}],De=class extends p{constructor(){super(),this.ereignisse=[],this.tag=0,this.art="",this.jetzt=0,this.module=null,this._breite=0}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(e=>{let t=Math.round(e[0].contentRect.width);Math.abs(t-this._breite)>4&&(this._breite=t)}),this._ro.observe(this)}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect()}get darstellung(){return this.art==="achse"||this.art==="liste"?this.art:(this._breite||this.clientWidth)>=560?"achse":"liste"}_jetzt(){return this.jetzt||Date.now()}_tag(){let e=new Date(this._jetzt());e.setHours(0,0,0,0),e.setDate(e.getDate()+(this.tag||0));let t=e.getTime();return e.setDate(e.getDate()+1),[t,e.getTime()]}_oeffnen(e){this._darf(e)&&x(this,"sw-navigiere",{act:"hzgo",k:e.modul})}_darf(e){return!!e.modul&&(!this.module||this.module.includes(e.modul))}_zeit(e){let t=$(e.start),s=$(e.ende);return isFinite(s)&&s>t?`${F(t)}–${F(s)}`:F(t)}_laeuft(e,t){let s=$(e.start),i=$(e.ende);return!this.tag&&(isFinite(i)&&s<=t&&t<=i||/ läuft$/.test(e.titel)&&s<=t)}_vorbei(e,t){let s=$(e.start),i=$(e.ende);return!this.tag&&!/ läuft$/.test(e.titel)&&(isFinite(i)?i:s+30*6e4)<t}_unter(e,t){let s=this._laeuft(e,t);return[s&&!isFinite($(e.ende))?"":(s?"jetzt · ":"")+this._zeit(e),e.text||""].filter(Boolean).join(" · ")}_label(e){return`${e.titel}, ${this._zeit(e)}${e.text?`, ${e.text}`:""}`}render(){let[e,t]=this._tag(),s=[...this.ereignisse||[]].filter(o=>isFinite($(o.start))).sort((o,l)=>$(o.start)-$(l.start)),i=s.filter(o=>$(o.start)<t&&(isFinite($(o.ende))?$(o.ende):$(o.start))>=e),a=s.filter(o=>!i.includes(o)&&$(o.start)>=t);return!i.length&&!a.length?n`<div class="leer">${this.tag?"Für morgen ist noch nichts geplant.":"Heute ist nichts Besonderes geplant."}</div>`:this.darstellung==="achse"?this._achse(i,a,e,t):this._liste(i,a)}_achse(e,t,s,i){let a=Math.max(360,this._breite||this.clientWidth||640),o=a>=700?104:40,l=a-o,u=this._jetzt(),b=6;for(let m of e)b=Math.min(b,Math.max(0,Math.floor((Math.max($(m.start),s)-s)/36e5)));let f=s+b*36e5,w=i-f,v=m=>Math.max(0,Math.min(1,(m-f)/w))*l,S=[];for(let m of ys){let y=e.filter(_=>m.arten.includes(_.art)||m.id==="sonst"&&!ys.some(A=>A.arten.includes(_.art)));if(!y.length)continue;let z={g:m,spuren:[],teile:[]};for(let _ of y){let A=v(Math.max($(_.start),f)),N=isFinite($(_.ende))?v($(_.ende)):A,q=N-A>4?N-A:0,Xe=Math.min(260,40+Math.max(_.titel.length*6.9,((_.text||"").length+12)*5.6)),Z=q?A:A-7,Ye=Math.max(q,Xe);Z+Ye>l&&(Z=Math.max(0,l-Ye));let Qe=z.spuren.findIndex(Ns=>Ns<=Z-6);Qe<0&&(Qe=z.spuren.length,z.spuren.push(0)),z.spuren[Qe]=Z+Ye,z.teile.push({e:_,links:Z,breite:Ye,bar:q,s:Qe})}S.push(z)}let L=[],D=0;for(let m of S)L.push(D),D+=m.spuren.length*ie;let pe=l>=900?2:3,Je=[];for(let m=Math.ceil(b/pe)*pe;m<=24;m+=pe)Je.push(m);let g=[[0,v(s+7.5*36e5)],[v(s+16.5*36e5),l]].filter(([m,y])=>y-m>2);return n`<div class="ax" role="list" aria-label="Tagesplan als Zeitachse" style="height:${D+22}px;--kopf:${o}px">
        ${S.map((m,y)=>n`<div class="zk" style="top:${L[y]}px;height:${m.spuren.length*ie-8}px"><sw-symbol name=${m.g.symbol} groesse="22"></sw-symbol>${o>60?n`<span>${m.g.name}</span>`:d}</div>
          <div class="sp" style="top:${L[y]}px;height:${m.spuren.length*ie-8}px"></div>`)}
        <div class="fl">
        ${g.map(([m,y])=>n`<div class="nacht" style="left:${m}px;width:${y-m}px;height:${D}px"></div>`)}
        ${S.map((m,y)=>m.teile.map(({e:z,links:_,breite:A,bar:N,s:q})=>n`<button role="listitem" class="it ${N?"":"pt"} ${this._vorbei(z,u)?"alt":""}" style="--f:${$s(z)};--bar:${N}px;top:${L[y]+q*ie}px;left:${_}px;width:${A}px"
            ?disabled=${!this._darf(z)} aria-label=${this._label(z)} data-id=${z.id} @click=${()=>this._oeffnen(z)}>
            ${N?d:n`<i class="pin" aria-hidden="true"></i>`}<span class="tx"><b>${z.titel}</b><small>${this._unter(z,u)}</small></span></button>`))}
        <div class="sk" style="top:${D}px">${Je.map(m=>n`<i style="left:${v(s+m*36e5)}px"></i><span style="left:${Math.min(l-10,Math.max(10,v(s+m*36e5)))}px">${String(m%24).padStart(2,"0")}</span>`)}</div>
        ${!this.tag&&u>=f&&u<i?n`<div class="jz" style="left:${v(u)}px;height:${D+6}px"><span>${F(u)}</span></div>`:d}
        </div>
      </div>${this._danach(t)}`}_liste(e,t){let s=this._jetzt(),i=[...e,...t],a=this.tag?-1:i.findIndex(l=>!this._vorbei(l,s)),[,o]=this._tag();return n`<div class="li" role="list" aria-label="Tagesplan">${i.map((l,u)=>{let b=$(l.start)>=o,f=n`<button role="listitem" class="z ${this._vorbei(l,s)?"alt":""} ${this._laeuft(l,s)?"lauf":""}" style="--f:${$s(l)}"
        ?disabled=${!this._darf(l)} aria-label=${this._label(l)} data-id=${l.id} @click=${()=>this._oeffnen(l)}>
        <time>${this._laeuft(l,s)?"jetzt":F($(l.start))}${b?n`<small>morgen</small>`:isFinite($(l.ende))?n`<small>bis ${F($(l.ende))}</small>`:d}</time>
        <span class="st" aria-hidden="true"><i></i></span><sw-symbol name=${ks[l.art]||"schedule"} groesse="30"></sw-symbol>
        <span><b>${l.titel}</b>${l.text?n`<small class="u">${l.text}</small>`:d}</span></button>`;return u===a&&u>0?n`<div class="jl" aria-hidden="true"><span>${F(s)}</span><i></i></div>${f}`:f})}</div>`}_danach(e){return e.length?n`<div class="dn"><span>Danach:</span>${e.slice(0,4).map(t=>n`<button ?disabled=${!this._darf(t)} data-id=${t.id} aria-label=${this._label(t)} @click=${()=>this._oeffnen(t)}>
      <sw-symbol name=${ks[t.art]||"schedule"} groesse="20"></sw-symbol>${t.titel} <em>${new Date($(t.start)).toLocaleDateString("de-DE",{weekday:"short"})} ${F($(t.start))}</em></button>`)}</div>`:d}};De.properties={ereignisse:{attribute:!1},tag:{type:Number},art:{type:String},jetzt:{type:Number},module:{attribute:!1},_breite:{state:!0}},De.styles=[k,h`
    :host { display: block; position: relative; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    button[disabled] { cursor: default; }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); padding: 10px 2px; }
    /* Zeitachse */
    .ax { position: relative; margin: 6px 0 0; }
    .sp { position: absolute; left: 0; right: 0; height: ${ie-8}px; border-radius: 10px; background: color-mix(in srgb, var(--sw-text) 2.5%, transparent); }
    .zk { position: absolute; left: 0; width: calc(var(--kopf) - 8px); display: flex; align-items: center; gap: 8px; font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); }
    .sp { left: var(--kopf); }
    .fl { position: absolute; left: var(--kopf); right: 0; top: 0; bottom: 0; }
    .it { position: absolute; display: flex; align-items: center; gap: 8px; height: ${ie-8}px; padding: 0 8px; border-radius: 10px; }
    .it::before { content: ""; position: absolute; left: 0; top: 7px; bottom: 7px; width: var(--bar); border-radius: 8px; background: color-mix(in srgb, var(--f) 26%, transparent); border: 1px solid color-mix(in srgb, var(--f) 55%, transparent); box-sizing: border-box; }
    .it:not([disabled]):hover::before { background: color-mix(in srgb, var(--f) 38%, transparent); }
    .it.pt { padding-left: 0; } .it.pt::before { display: none; }
    .pin { position: relative; flex: none; width: 14px; height: 14px; border-radius: 50%; background: var(--f); box-shadow: 0 0 0 3px var(--sw-blatt); }
    .it.alt { opacity: .5; }
    .it .tx { position: relative; min-width: 0; }
    .it b { display: block; font: var(--sw-schrift-klein); font-weight: 700; color: var(--sw-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .it small { display: block; font: var(--sw-schrift-klein); font-size: 11px; color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sk { position: absolute; left: 0; right: 0; height: 22px; border-top: 1px solid var(--sw-linie2); margin-top: 2px; }
    .sk span { position: absolute; top: 5px; transform: translateX(-50%); font: var(--sw-schrift-klein); font-size: 11px; color: var(--sw-leise); font-variant-numeric: tabular-nums; }
    .sk i { position: absolute; top: -4px; width: 1px; height: 4px; background: var(--sw-linie2); }
    .jz { position: absolute; top: -6px; bottom: 0; width: 2px; margin-left: -1px; background: var(--sw-akzent); border-radius: 2px; pointer-events: none; z-index: 2; }
    .jz span { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); font: var(--sw-schrift-etikett); color: var(--sw-auf-akzent); background: var(--sw-akzent); padding: 1px 6px; border-radius: 99px; white-space: nowrap; }
    .nacht { position: absolute; top: 0; background: color-mix(in srgb, var(--sw-grund) 45%, transparent); pointer-events: none; border-radius: 10px; }
    .dn { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 10px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .dn button { display: inline-flex; align-items: center; gap: 6px; color: var(--sw-text); }
    .dn em { font-style: normal; color: var(--sw-leise); }
    /* Liste */
    .li { display: grid; }
    .z { display: grid; grid-template-columns: 58px 22px 34px minmax(0, 1fr); align-items: center; gap: 0 8px; min-height: 52px; padding: 4px 2px; border-radius: 10px; }
    .z:not([disabled]):hover { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    .z.alt { opacity: .5; }
    .z time { font: var(--sw-schrift-klein); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--sw-text); }
    .z time small { display: block; font-weight: 500; color: var(--sw-leise); }
    .st { position: relative; align-self: stretch; display: grid; place-items: center; }
    .st::before { content: ""; position: absolute; top: -4px; bottom: -4px; left: 50%; width: 2px; margin-left: -1px; background: var(--sw-linie2); }
    .z:first-child .st::before { top: 50%; } .z:last-of-type .st::before { bottom: 50%; }
    .st i { position: relative; width: 10px; height: 10px; border-radius: 50%; background: var(--f); box-shadow: 0 0 0 3px var(--sw-blatt); }
    .z.lauf .st i { width: 14px; height: 14px; box-shadow: 0 0 0 3px var(--sw-blatt), 0 0 0 6px color-mix(in srgb, var(--f) 35%, transparent); }
    .z b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font: var(--sw-schrift-text); font-weight: 600; overflow: hidden; }
    .z small.u { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .jl { display: grid; grid-template-columns: 58px 22px 1fr; gap: 0 8px; align-items: center; height: 18px; }
    .jl span { font: var(--sw-schrift-etikett); color: var(--sw-akzent); }
    .jl i { height: 2px; grid-column: 2 / 4; background: linear-gradient(90deg, var(--sw-akzent), transparent); border-radius: 2px; }
    @media (prefers-reduced-motion: reduce) { .it { transition: none; } }
  `];c("sw-tagesplan",De);var Pe=class extends p{constructor(){super(),this.modul="",this.symbol="",this.titel="",this.satz="",this.einstellungen=!1,this.anordnung="auto",this.ohneTitel=!1,this.breitbild=!1,this._form="breit"}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(t=>{let s=t[0].contentRect.width,i=s>=1100?"breit":s>=640?"mittel":"schmal";i!==this._form&&(this._form=i)}),this._ro.observe(this);let e=this.getBoundingClientRect().width;e&&(this._form=e>=1100?"breit":e>=640?"mittel":"schmal")}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect()}get form(){return this.anordnung==="wand"?"wand":this._form}updated(){this.dataset.form=this.anordnung==="wand"?"wand":this._form,this.modul&&this.style.setProperty("--mf",`var(--sw-modul-${this.modul})`)}_einst(){x(this,"sw-einstellungen",{modul:this.modul})}render(){let e=this.anordnung==="wand",t=n`<header class="kopf ${this.einstellungen?"mit-ek":""}">
        ${this.symbol?n`<div class="sym" aria-hidden="true"><sw-symbol name=${this.symbol} groesse=${this._form==="schmal"?30:36}></sw-symbol></div>`:d}
        <div class="tt"><h1>${this.titel}</h1>${this.satz?n`<p class="satz">${this.satz}</p>`:d}</div>
        <div class="st"><slot name="steuerung"></slot>
          ${this.einstellungen?n`<button class="ek" @click=${this._einst} aria-label=${`${this.titel} einstellen`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg><span>Einstellungen</span></button>`:d}
        </div></header>`;return e?n`<div class="w">${t}<div class="g">
        <div class="bil"><slot name="bilanz"></slot></div>
        <div class="haupt"><slot></slot><div class="det"><slot name="details"></slot></div></div>
        <aside class="seite" aria-label="Zusammenhang"><slot name="seite"></slot></aside></div></div>`:n`${t}<div class="g">
        <div class="haupt"><slot name="bilanz"></slot><slot></slot><div class="det"><slot name="details"></slot></div></div>
        <aside class="seite" aria-label="Zusammenhang"><slot name="seite"></slot></aside></div>`}};Pe.properties={modul:{type:String},symbol:{type:String},titel:{type:String},satz:{type:String},einstellungen:{type:Boolean},anordnung:{type:String,reflect:!0},ohneTitel:{type:Boolean,attribute:"ohne-titel",reflect:!0},breitbild:{type:Boolean,reflect:!0},_form:{state:!0}},Pe.styles=[k,h`
    :host { display: block; container-type: inline-size; --mf: var(--sw-modul-st); color: var(--sw-text); font: var(--sw-schrift-text); }
    .kopf { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 16px; }
    .sym { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; flex: none;
      ${E} }
    .tt { flex: 1 1 220px; min-width: 0; }
    h1 { margin: 0; font: var(--sw-schrift-titel); letter-spacing: -.01em; }
    .satz { margin: 2px 0 0; color: var(--sw-leise); font: var(--sw-schrift-text); }
    .st { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
    .ek { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: var(--sw-rund-knopf); cursor: pointer;
      ${E} font: var(--sw-schrift-text); font-weight: 600; }
    .ek:hover { filter: brightness(1.06); }
    .ek svg { width: 18px; height: 18px; }
    .g { display: grid; gap: 16px; align-items: start; }
    .haupt, .seite { display: grid; gap: 16px; min-width: 0; align-content: start; }
    .det { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    ::slotted(*) { min-width: 0; }
    /* breit: zweispaltig */
    :host([data-form="breit"]) .g { grid-template-columns: minmax(0, 1fr) 340px; }
    /* breitbild: das Hauptbild braucht die volle Breite (Hausfluss) – die Seitenspalte steht darunter in drei Spalten */
    :host([breitbild][data-form="breit"]) .g { grid-template-columns: minmax(0, 1fr); }
    :host([breitbild][data-form="breit"]) .seite { grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; }
    /* mittel: eine Spalte, die Seitenspalte darunter zweispaltig */
    :host([data-form="mittel"]) .seite { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([data-form="mittel"]) .seite ::slotted(sw-tipp) { grid-column: 1 / -1; }
    :host([breitbild][data-form="breit"]) .seite ::slotted(sw-tipp) { grid-column: auto; }
    /* schmal: gestapelt, Kopf kompakt */
    :host([data-form="schmal"]) .kopf { gap: 10px; margin-bottom: 12px; }
    :host([data-form="schmal"]) .sym { width: 42px; height: 42px; border-radius: 13px; }
    :host([data-form="schmal"]) h1 { font-size: 20px; }
    :host([data-form="schmal"]) .st { flex-basis: 100%; justify-content: flex-start; }
    /* N7: Einstellungen oben rechts neben dem Titel, die Steuerung darunter hat die volle Breite */
    :host([data-form="schmal"]) .kopf.mit-ek { position: relative; padding-right: 50px; }
    :host([data-form="schmal"]) .kopf.mit-ek .st { flex: 0 0 calc(100% + 50px); margin-right: -50px; }
    :host([data-form="schmal"]) .kopf.mit-ek .ek { position: absolute; right: 0; top: 0; }
    :host([data-form="schmal"]) .det { grid-template-columns: minmax(0, 1fr); }
    :host([data-form="schmal"]) .g, :host([data-form="schmal"]) .haupt, :host([data-form="schmal"]) .seite, :host([data-form="schmal"]) .det { gap: 12px; }
    :host([data-form="schmal"]) .ek span { display: none; }
    :host([data-form="schmal"]) .ek { width: 40px; padding: 0; justify-content: center; }
    /* Wand (Tablet-Modus): drei Spalten, keine Seite scrollt */
    :host([anordnung="wand"]) { height: 100%; }
    :host([anordnung="wand"]) .w { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100%; }
    :host([anordnung="wand"]) .g { grid-template-columns: 280px minmax(0, 1fr) 320px; height: 100%; min-height: 0; align-items: stretch; }
    :host([anordnung="wand"]) .bil, :host([anordnung="wand"]) .haupt, :host([anordnung="wand"]) .seite { min-height: 0; overflow: hidden; }
    :host([anordnung="wand"]) .haupt { grid-template-rows: minmax(0, 1fr) auto; }
    :host([anordnung="wand"]) .det { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :host([anordnung="wand"]) .kopf { margin-bottom: 12px; }
    /* Titel steht schon in der Kopfzeile drumherum (Tablet-Modus): nur die Steuerung bleibt */
    :host([ohne-titel]) .sym, :host([ohne-titel]) .tt { display: none; }
    :host([ohne-titel]) .st { flex: 1; justify-content: flex-start; }
  `];c("sw-modulseite",Pe);var We=class extends p{constructor(){super(),this.titel="",this.fuellen=!1}render(){return n`<section class="k" aria-label=${this.titel||d}>${this.titel?n`<div class="h"><span class="e">${this.titel}</span><slot name="aktion"></slot></div>`:d}<div class="i"><slot></slot></div></section>`}};We.properties={titel:{type:String},fuellen:{type:Boolean,reflect:!0}},We.styles=h`
    :host { display: block; min-width: 0; }
    .k { ${C} border-radius: var(--sw-rund-karte); padding: 14px 16px 16px; box-sizing: border-box; height: 100%; }
    :host([fuellen]) .k { display: flex; flex-direction: column; } :host([fuellen]) .i { flex: 1; min-height: 0; overflow: auto; }
    .h { display: flex; align-items: center; gap: 10px; min-height: 24px; margin-bottom: 10px; }
    .e { flex: 1; font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); }
  `;c("sw-karte",We);var Be=class extends p{constructor(){super(),this.werte=[],this._sp=4}connectedCallback(){super.connectedCallback();let e=s=>{let i=(this.werte||[]).length||4;return s>=150*i?i:s>=300?2:1};this._ro=new ResizeObserver(s=>{let i=e(s[0].contentRect.width);i!==this._sp&&(this._sp=i)}),this._ro.observe(this);let t=this.getBoundingClientRect().width;t&&(this._sp=e(t))}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect()}get spalten(){return this._sp}render(){let e=(this.werte||[]).slice(0,4),t=Math.min(this._sp,e.length||1);return n`<div class="b s${t}" role="group" aria-label="Bilanz" style="grid-template-columns:repeat(${t},minmax(0,1fr))">${e.map(s=>{let i=s.trend==="auf"?"↑ ":s.trend==="ab"?"↓ ":"",a=s.gut===!0?"gut":s.gut===!1?"schlecht":"";return n`<div class="z"><div class="t">${s.titel}</div><div class="w" style="color:${se(s.art)}">${s.wert}${s.einheit?n`<small>${s.einheit}</small>`:d}</div>
        ${s.vergleich?n`<div class="v ${a}">${i}${s.vergleich}</div>`:d}</div>`})}</div>`}};Be.properties={werte:{type:Array},_sp:{state:!0}},Be.styles=h`
    :host { display: block; min-width: 0; }
    .b { display: grid; ${C} border-radius: var(--sw-rund-karte); overflow: hidden; }
    .z { padding: 14px 18px; min-width: 0; }
    .z + .z { border-left: 1px solid var(--sw-linie); }
    .b.s2 .z:nth-child(odd) { border-left: 0; } .b.s2 .z:nth-child(n+3) { border-top: 1px solid var(--sw-linie); }
    .b.s1 .z { border-left: 0; } .b.s1 .z + .z { border-top: 1px solid var(--sw-linie); }
    .t { font: var(--sw-schrift-klein); font-weight: 600; color: var(--sw-leise); }
    .w { font: var(--sw-schrift-anzeige); font-size: 30px; letter-spacing: -.01em; font-variant-numeric: tabular-nums; margin-top: 4px; white-space: nowrap; }
    .w small { font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-leise); margin-left: 4px; }
    .v { font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .v.gut { color: var(--sw-gut); } .v.schlecht { color: var(--sw-schlecht); }
  `;c("sw-bilanz",Be);var Ue=class extends p{constructor(){super(),this.eintraege=[],this.module=null,this.titel="Verbunden mit"}_darf(e){return!this.module||this.module.includes(e.modul)}render(){let e=this.eintraege||[];return e.length?n`<section class="k" aria-label=${this.titel}><div class="e">${this.titel}</div>${e.map(t=>n`<button ?disabled=${!this._darf(t)} data-modul=${t.modul}
        style="--f:var(--sw-modul-${t.modul}, var(--sw-akzent))" aria-label=${`${t.titel}: ${t.richtung==="nutzt"?"nutzt Werte von hier":"liefert Werte"}${t.wert?`, ${t.wert}`:""}`}
        @click=${()=>this._darf(t)&&x(this,"sw-navigiere",{act:"hzgo",k:t.modul})}>
        <span class="s" aria-hidden="true"><sw-symbol name=${t.symbol} groesse="24"></sw-symbol></span>
        <span><b>${t.titel}</b><small>${t.richtung==="nutzt"?"nutzt · ":t.richtung==="liefert"?"liefert · ":""}${t.text||""}</small></span>
        <span class="w">${t.wert||""}</span><span class="r" aria-hidden="true">${this._darf(t)?"›":""}</span></button>`)}</section>`:d}};Ue.properties={eintraege:{type:Array},module:{type:Array},titel:{type:String}},Ue.styles=[k,h`
    :host { display: block; }
    .k { ${C} border-radius: var(--sw-rund-karte); padding: 12px 10px 6px; }
    .e { font: var(--sw-schrift-etikett); letter-spacing: .12em; text-transform: uppercase; color: var(--sw-leise); margin: 2px 6px 6px; }
    button { all: unset; box-sizing: border-box; width: 100%; display: grid; grid-template-columns: 34px minmax(0, 1fr) auto 12px; gap: 10px; align-items: center;
      padding: 8px 6px; border-radius: 10px; cursor: pointer; }
    button:hover:not([disabled]) { background: color-mix(in srgb, var(--sw-text) 4%, transparent); }
    button[disabled] { cursor: default; opacity: .6; }
    button:focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 0; }
    .s { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; ${E} }
    b { display: block; font: var(--sw-schrift-text); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .w { font: var(--sw-schrift-text); font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .r { font: var(--sw-schrift-klein); color: var(--sw-leise); }
  `];c("sw-verbunden",Ue);var Oe=class extends p{constructor(){super(),this.titel="Tipp"}render(){return n`<aside class="t"><span class="i" aria-hidden="true">!</span><div><b>${this.titel}</b><slot></slot></div></aside>`}};Oe.properties={titel:{type:String}},Oe.styles=h`
    :host { display: block; }
    .t { display: flex; gap: 10px; padding: 12px 14px; border-radius: var(--sw-rund-karte); ${C} font: var(--sw-schrift-klein); color: var(--sw-text); }
    b { display: block; color: var(--sw-sonne); margin-bottom: 2px; }
    .i { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--sw-sonne); color: var(--sw-blatt); font-weight: 800; font-size: 13px; }
  `;c("sw-tipp",Oe);var je=class extends p{constructor(){super(),this.text="",this.ende=!1}render(){return n`<div role="group" aria-label="Zeitraum blättern"><button aria-label="zurück" @click=${()=>x(this,"sw-blaettern",{schritt:-1})}>‹</button>
      <span aria-live="polite">${this.text}</span><button aria-label="weiter" ?disabled=${this.ende} @click=${()=>x(this,"sw-blaettern",{schritt:1})}>›</button></div>`}};je.properties={text:{type:String},ende:{type:Boolean}},je.styles=[k,h`
    :host { display: inline-flex; }
    div { display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 3px; border-radius: var(--sw-rund-knopf); ${E} }
    button { all: unset; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 9px; cursor: pointer; color: var(--sw-text); font-size: 18px; }
    button:hover:not([disabled]) { background: var(--sw-flaeche3); } button[disabled] { opacity: .35; cursor: default; }
    button:focus-visible { outline: 2px solid var(--sw-akzent); }
    span { font: var(--sw-schrift-text); font-weight: 600; min-width: 120px; text-align: center; padding: 0 4px; font-variant-numeric: tabular-nums; }
  `];c("sw-blaettern",je);var ii={muell:"fenster_heizung/mu_get"},Wt="sw-n2-abo-",ri=2e5,ni=5e3;function ai(r,e){return r===e?!0:!r||!e?!1:r.state===e.state&&!!r.last_updated&&r.last_updated===e.last_updated}var ft=class{constructor(){this.beob=new Map;this.abos=new Map;this.zaehler={hass:0,geweckt:0,abo:0}}get hass(){return this._hass}zustand(e){return this._hass?.states?.[e]}setHass(e){let t=this._hass;if(this._hass=e,this.zaehler.hass++,!e)return;if(t?.connection!==e.connection)for(let[i,a]of this.abos)a.hoerer.size&&this.neuVerbinden(i,a);let s=new Set;for(let[i,a]of this.beob)(!t||!ai(t.states?.[i],e.states?.[i]))&&a.forEach(o=>s.add(o));this.zaehler.geweckt+=s.size,s.forEach(i=>{try{i()}catch(a){console.error("[next2] Beobachter",a)}})}beobachte(e,t){let s=[...new Set(e)];for(let i of s){let a=this.beob.get(i);a||this.beob.set(i,a=new Set),a.add(t)}return()=>{for(let i of s){let a=this.beob.get(i);a?.delete(t),a&&!a.size&&this.beob.delete(i)}}}abo(e,t){let s=this.abos.get(e);if(!s){s={stand:{nr:0,laedt:!0,veraltet:!1},hoerer:new Set};let a=this.lies(e);a!==void 0&&(s.stand={wert:a,nr:0,laedt:!0,veraltet:!0}),this.abos.set(e,s)}s.ende&&(clearTimeout(s.ende),s.ende=void 0),s.hoerer.add(t),s.ab||this.verbinden(e,s);let i=s;return()=>{i.hoerer.delete(t),!i.hoerer.size&&!i.ende&&(i.ende=setTimeout(()=>{i.ende=void 0,this.trennen(i)},ni))}}stand(e){return this.abos.get(e)?.stand??{nr:0,laedt:!0,veraltet:!1}}aktiveAbos(){return[...this.abos].filter(([,e])=>!!e.ab).map(([e])=>e)}melde(e){this.zaehler.abo++,e.hoerer.forEach(t=>{try{t()}catch(s){console.error("[next2] Abo",s)}})}setze(e,t,s,i){t.stand={wert:s,nr:i,laedt:!1,veraltet:!1},this.schreib(e,s),this.melde(t)}verbinden(e,t){let s=this._hass?.connection;if(t.con=s,!s?.subscribeMessage){t.ab=Promise.resolve(void 0),this.ersatz(e,t);return}t.ab=s.subscribeMessage(i=>{let a=i;this.setze(e,t,a.daten,a.nr??t.stand.nr+1)},{type:"fenster_heizung/abo",modul:e}).catch(async i=>{i?.code==="unknown_command"||i?.code==="not_supported"?await this.ersatz(e,t):(t.stand={...t.stand,laedt:!1,fehler:i?.message||String(i)},this.melde(t))})}async ersatz(e,t){let s=ii[e];if(!s||!this._hass?.callWS){t.stand={...t.stand,laedt:!1,fehler:"Keine Verbindung"},this.melde(t);return}try{this.setze(e,t,await this._hass.callWS({type:s}),t.stand.nr+1)}catch(i){t.stand={...t.stand,laedt:!1,fehler:i?.message||String(i)},this.melde(t)}}trennen(e){let t=e.ab;e.ab=void 0,t?.then(s=>{try{s?.()}catch{}})}neuVerbinden(e,t){t.con!==this._hass?.connection&&(this.trennen(t),this.verbinden(e,t))}lies(e){try{let t=sessionStorage.getItem(Wt+e);return t?JSON.parse(t):void 0}catch{return}}schreib(e,t){try{let s=JSON.stringify(t);s.length<=ri?sessionStorage.setItem(Wt+e,s):sessionStorage.removeItem(Wt+e)}catch{}}},W=new ft;var M={erstesBild:0,alt:0,n2:0,fehler:0,seit:typeof performance<"u"?performance.now():0,gesendet:0},oi=15*6e4;function Bt(){!M.erstesBild&&typeof performance<"u"&&(M.erstesBild=Math.round(performance.now()))}function li(){let r=typeof window<"u"&&window.innerWidth||1e3;return r<600?"handy":r<1100?"tablet":"pc"}function _s(r=performance.now()){let e=(r-M.seit)/6e4;if(e<1)return null;let t=s=>Math.min(1e4,Math.round(s/e*10)/10);return{type:"fenster_heizung/mess",dev:li(),laden:Math.min(6e4,M.erstesBild),neu_alt:t(M.alt),neu_n2:t(M.n2),fehler:Math.min(99,M.fehler)}}async function Ie(r=performance.now()){let e=_s(r),t=W.hass;if(!e||!t?.callWS)return!1;M.alt=M.n2=M.fehler=0,M.seit=r,M.gesendet++;try{return await t.callWS(e),!0}catch{return!1}}var zs=!1;function Ut(){zs||typeof window>"u"||(zs=!0,setInterval(()=>{Ie()},oi),document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&Ie()}))}function Y(r,e,t=""){M.fehler++;let s=e;try{customElements.get("fenster-heizung-panel")?._errInst?._errSend?.({src:"oberflaeche",kind:String(s?.name||"Fehler").slice(0,60),where:`next2 · ${r}${t?" · "+t:""}`.slice(0,120),msg:String(s?.message||e||"").slice(0,600)})}catch{}console.error(`[next2] ${r}`,e)}var H=class extends p{constructor(){super(...arguments);this.modul="";this.kaputt=!1}render(){if(this.kaputt)return d;try{return this.zeichne()}catch(t){this.kaputt=!0;let s={modul:this.modul||this.localName,fehler:t,wo:this.localName,neu:()=>this.neuStarten()};return queueMicrotask(()=>{let i=new CustomEvent("sw-fehler",{detail:s,bubbles:!0,composed:!0,cancelable:!0});this.dispatchEvent(i)&&Y(s.modul,t,s.wo)}),d}}updated(t){super.updated(t),M.n2++}neuStarten(){this.kaputt=!1,this.requestUpdate()}};var di=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];function hi(r,e){let t=[],s=[],i=[];for(let a=0;a<r;a++){if(a>=e){t.push(null),s.push(null),i.push(null);continue}let o=a*37%11;t.push(Math.round((4+o*1.3+a%3)*10)/10),s.push(Math.round((1.5+a*5%4*.6)*10)/10),i.push(Math.round((2+a*7%5*.9)*10)/10)}return[{name:"Sonne",art:"sonne",werte:t},{name:"Akku",art:"gut",werte:s},{name:"Netz",art:"schlecht",werte:i}]}var Ve=class extends H{constructor(){super(),this.modul="en",this.anordnung="auto",this._z="monat",this._m=11,this._blatt=!1,this._aend=0}zeichne(){let e=this.anordnung==="wand",t=[{titel:"Erzeugt",wert:"412",einheit:"kWh",vergleich:"+18 % zum Vormonat",art:"sonne",trend:"auf",gut:!0},{titel:"Verbraucht",wert:"386",einheit:"kWh",vergleich:"−4 % zum Vormonat",art:"info",trend:"ab",gut:!0},{titel:"Autarkie",wert:"71",einheit:"%",vergleich:"Ziel 70 % erreicht",art:"gut",gut:!0},{titel:"Gespart",wert:"118,40",einheit:"€",vergleich:"bei 31,2 ct/kWh",art:"akzent"}],s=[{modul:"gs",symbol:"plug",titel:"Gerätestrom",text:"Waschmaschine läuft mit 92 % Sonne",wert:"38 kWh",richtung:"nutzt"},{modul:"ev",symbol:"car",titel:"E-Auto",text:"11 Ladungen",wert:"74 kWh",richtung:"nutzt"},{modul:"dt",symbol:"price",titel:"Stromtarif",text:"Preis jetzt",wert:"28,4 ct",richtung:"liefert"},{modul:"sp",symbol:"forecast",titel:"Solar-Prognose",text:"Morgen",wert:"11 kWh",richtung:"liefert"}],i=31,a=Array.from({length:i},(o,l)=>String(l+1));return n`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz="Diesen Monat deckt die Sonne 71 % – 9 Tage ganz ohne Netz." einstellungen
        anordnung=${e?"wand":"auto"} @sw-einstellungen=${()=>{this._blatt=!0}}>
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${[{wert:"tag",text:"Tag"},{wert:"woche",text:"Woche"},{wert:"monat",text:"Monat"},{wert:"jahr",text:"Jahr"}]}
        wert=${this._z} @sw-wechsel=${o=>{this._z=o.detail.wert}}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${`${di[(this._m+12)%12]} 2026`} ?ende=${this._m>=11} @sw-blaettern=${o=>{this._m=Math.min(11,this._m+o.detail.schritt)}}></sw-blaettern>
      <sw-bilanz slot="bilanz" .werte=${t}></sw-bilanz>
      <sw-karte titel="Verbrauch je Tag · Woher" ?fuellen=${e}>
        <sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe=${e?260:240} .beschriftungen=${a} .reihen=${hi(i,19)}></sw-diagramm>
      </sw-karte>
      <sw-karte slot="details" titel="Kosten-Treppe">
        <div class="tr" role="img" aria-label="Ohne Anlage 154 €, Sonne −62 €, Akku −24 €, bezahlt 68 €">
          <div><b>154 €</b><i style="height:96px;background:var(--sw-schlecht)"></i>Ohne Anlage</div>
          <div><b>−62 €</b><i style="height:38px;background:var(--sw-sonne)"></i>Sonne</div>
          <div><b>−24 €</b><i style="height:16px;background:var(--sw-gut)"></i>Akku</div>
          <div><b>68 €</b><i style="height:44px;background:var(--sw-info)"></i>Bezahlt</div></div>
      </sw-karte>
      <sw-karte slot="details" titel="Größte Verbraucher">
        <div class="vb">${[["heatpump","Wärmepumpe","126 kWh",33],["car","E-Auto","74 kWh",19],["washer","Waschen & Trocknen","38 kWh",10]].map(([o,l,u,b])=>n`<div><sw-symbol name=${o} groesse="26"></sw-symbol><span>${l}<small>${u} · ${b} %</small></span><u><span style="width:${b*3}%"></span></u></div>`)}</div>
      </sw-karte>
      <sw-karte slot="seite" titel="Herkunft im Dezember">
        <div class="zs"><sw-ring wert="71" art="gut" groesse="104" text="71 %" beschriftung="Autarkie 71 %"></sw-ring>
          <div class="lg"><span><i style="background:var(--sw-sonne)"></i>Sonne <b>55 %</b></span><span><i style="background:var(--sw-gut)"></i>Akku <b>16 %</b></span><span><i style="background:var(--sw-schlecht)"></i>Netz <b>29 %</b></span></div></div>
      </sw-karte>
      <sw-verbunden slot="seite" .eintraege=${s}></sw-verbunden>
      ${e?"":n`<sw-tipp slot="seite">Die Wärmepumpe läuft an sonnigen Tagen am günstigsten zwischen 11 und 14 Uhr. Im Dezember wären so 8 € weniger angefallen.</sw-tipp>`}
    </sw-modulseite>
    <sw-blatt titel="Energie einstellen" ?offen=${this._blatt} @sw-schliessen=${()=>{this._blatt=!1}}>
      <div class="ez">
        <div class="r"><span>Kosten in der Bilanz zeigen</span><sw-schalter beschriftung="Kosten in der Bilanz zeigen" an @sw-wechsel=${()=>{this._aend++}}></sw-schalter></div>
        <div class="r"><span>Vergleich mit dem Vormonat</span><sw-schalter beschriftung="Vergleich mit dem Vormonat" an @sw-wechsel=${()=>{this._aend++}}></sw-schalter></div>
        <div class="r"><span>Akku getrennt ausweisen</span><sw-schalter beschriftung="Akku getrennt ausweisen" @sw-wechsel=${()=>{this._aend++}}></sw-schalter></div>
        <p>Energiequellen und Preise stehen unter Einstellungen › Haus – hier nur, wie Energie sie zeigt.</p>
      </div>
      <sw-speichern-leiste slot="fuss" anzahl=${this._aend} @sw-verwerfen=${()=>{this._aend=0}} @sw-speichern=${()=>{this._aend=0,this._blatt=!1}}></sw-speichern-leiste>
    </sw-blatt>`}};Ve.properties={anordnung:{type:String},_z:{state:!0},_m:{state:!0},_blatt:{state:!0},_aend:{state:!0}},Ve.styles=h`
    :host { display: block; }
    .zs { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; }
    .lg { display: grid; gap: 8px; font: var(--sw-schrift-klein); }
    .lg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
    .lg b { float: right; font-variant-numeric: tabular-nums; }
    .tr { display: flex; align-items: flex-end; gap: 10px; min-height: 150px; }
    .tr div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .tr i { display: block; border-radius: 8px; }
    .tr b { color: var(--sw-text); }
    .vb { display: grid; gap: 10px; }
    .vb div { display: grid; grid-template-columns: 28px minmax(0, 1fr) 90px; gap: 10px; align-items: center; font: var(--sw-schrift-klein); }
    .vb small { color: var(--sw-leise); display: block; }
    .vb u { display: block; height: 6px; border-radius: 3px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .vb u span { display: block; height: 100%; background: var(--sw-info); border-radius: 3px; }
    .ez { display: grid; gap: 14px; padding: 4px 0 20px; }
    .ez .r { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 6px 0; border-bottom: 1px solid var(--sw-linie); font: var(--sw-schrift-text); }
    .ez p { margin: 0; font: var(--sw-schrift-klein); color: var(--sw-leise); }
  `;c("sw-schablone-test",Ve);var pi=[{wert:"day",text:"Tag"},{wert:"week",text:"Woche"},{wert:"month",text:"Monat"},{wert:"year",text:"Jahr"}],Es=(r,e=1)=>r.toLocaleString("de-DE",{minimumFractionDigits:e,maximumFractionDigits:e}),re=r=>`${r<0?"−":""}${Es(Math.abs(r),2)} €`,ci=r=>Es(r,r>=100?0:1),Ge=class extends H{constructor(){super(),this.modul="en",this.daten=null,this.module=null,this.anordnung="auto"}_los(e,t=""){x(this,"sw-navigiere",{act:e,k:t})}_treppe(e){let a=Math.max(.01,e.ohne,e.netto),o=104/a,l=78,u=[{l:"Ohne Anlage",v:e.ohne,von:0,bis:e.ohne,f:"var(--sw-fuell-schlecht)"},{l:"Eigenverbrauch",v:-e.eigen,von:e.ohne-e.eigen,bis:e.ohne,f:"var(--sw-fuell-sonne)"},{l:"Vergütung",v:-e.verguetung,von:e.ohne-e.eigen-e.verguetung,bis:e.ohne-e.eigen,f:"var(--sw-fuell-gut)"},{l:e.netto>=0?"Bezahlt":"Plus",v:e.netto,von:Math.min(0,e.netto),bis:Math.max(0,e.netto),f:"var(--sw-fuell-info)"}],b=f=>132-f*o;return R`<svg viewBox="0 0 ${440} ${170}" role="img" aria-label=${`Ohne Anlage ${re(e.ohne)}, Eigenverbrauch spart ${re(e.eigen)}, Vergütung ${re(e.verguetung)}, ${e.netto>=0?"bezahlt":"Plus"} ${re(Math.abs(e.netto))}`}>
      <line x1="0" x2=${440} y1=${132} y2=${132} stroke="var(--sw-linie2)" />
      ${u.map((f,w)=>{let v=10+w*108,S=b(Math.max(f.von,f.bis)),L=Math.max(3,Math.abs(f.bis-f.von)*o);return R`<rect x=${v} y=${S} width=${l} height=${L} rx="7" fill=${f.f} />
          ${w<3?R`<line x1=${v+l} x2=${v+108} y1=${b(w===0?e.ohne:f.von)} y2=${b(w===0?e.ohne:f.von)} stroke="var(--sw-linie2)" stroke-dasharray="3 3" />`:d}
          <text class="w" x=${v+l/2} y=${S-6} text-anchor="middle">${w===1||w===2?"−"+re(Math.abs(f.v)):re(Math.abs(f.v))}</text>
          <text x=${v+l/2} y=${152} text-anchor="middle">${f.l}</text>`})}</svg>`}zeichne(){let e=this.daten,t=this.anordnung==="wand";if(!e)return n`<sw-bereich zustand="laedt" titel="Energie"></sw-bereich>`;if(e.status==="einrichten")return n`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz="Solar, Netz und Akku auf einer Seite – Bilanz, Verlauf, Herkunft und Kosten.">
        <sw-bereich zustand="leer" symbol="energyMix" titel="Energie-Übersicht einrichten" text="Wähle den Sensor für die Solar-Leistung und den Netz-Sensor. Danach siehst du Bilanz, Verlauf, Herkunft und Kosten."
          aktion=${e.admin?"Einrichten":""} @sw-aktion=${()=>this._los("mdensetup")}></sw-bereich></sw-modulseite>`;let s=n`
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${pi} wert=${e.zeitraum} @sw-wechsel=${l=>this._los("enrange",l.detail.wert)}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${e.periode} ?ende=${e.ende} @sw-blaettern=${l=>this._los("enoff",String(l.detail.schritt))}></sw-blaettern>
      ${e.ende?d:n`<button slot="steuerung" class="heute" @click=${()=>this._los("enoff","0")}>Heute</button>`}`,i=e.herkunft,a=e.kosten,o=i?n`<sw-karte slot="seite" titel=${i.titel}><div class="zs">
        <sw-ring wert=${i.autarkie??0} art="gut" groesse="104" text=${i.autarkie==null?"–":`${i.autarkie} %`} beschriftung=${`Autarkie ${i.autarkie??"–"} %`}></sw-ring>
        <div class="lg">${[["Sonne",i.sonne,"sonne"],["Akku",i.akku,"gut"],["Netz",i.netz,"schlecht"]].map(([l,u,b])=>{let f=i.sonne+i.akku+i.netz;return n`<span><i style="background:var(--sw-fuell-${b})"></i>${l} <b>${f>0?Math.round(u/f*100):0} %</b></span>`})}<span style="color:var(--sw-leise)">Autarkie: Anteil ohne Netz</span></div></div></sw-karte>`:d;return n`<sw-modulseite modul="en" symbol="energyMix" titel="Energie" satz=${e.satz} ?einstellungen=${e.admin} ?ohne-titel=${t} anordnung=${t?"wand":"auto"}
        @sw-einstellungen=${()=>this._los("n2sa0","en|mdenset")}>
      ${s}
      <sw-bilanz slot="bilanz" .werte=${e.bilanz}></sw-bilanz>
      <sw-karte titel=${e.verlauf?e.verlauf.titel:"Verlauf"} ?fuellen=${t}>
        ${e.verlauf?n`<sw-diagramm typ="balken" gestapelt einheit=${e.verlauf.einheit} hoehe=${250} dezimal="1" .beschriftungen=${e.verlauf.beschriftungen} .reihen=${e.verlauf.reihen}></sw-diagramm>`:n`<div class="leer">Für diesen Zeitraum gibt es noch keine Werte.</div>`}
        ${e.hinweis?n`<div class="hw">${e.hinweis}</div>`:d}
      </sw-karte>
      <sw-karte slot="details" titel=${`Kosten · ${e.periode}`}>
        ${a?n`<div class="tr">${this._treppe(a)}<div class="fu">${a.preis}</div></div>`:n`<div class="leer">Noch keine Werte für die Kosten.</div>`}
      </sw-karte>
      <sw-karte slot="details" titel=${e.verbraucherTitel||"Wohin der Strom geht"}>
        ${e.verbraucher&&e.verbraucher.length?n`<div class="vb">${e.verbraucher.map(l=>n`<div class="z"><sw-symbol name=${l.symbol} groesse="28"></sw-symbol>
            <span>${l.titel}<small>${ci(l.kwh)} kWh · ${Math.round(l.anteil)} %</small></span><u><span style="width:${Math.min(100,l.anteil)}%"></span></u></div>`)}</div>`:n`<div class="leer">${e.verbraucherHinweis||"Keine Aufteilung für diesen Zeitraum."}</div>`}
      </sw-karte>
      ${o}
      <sw-verbunden slot="seite" .eintraege=${e.verbunden} .module=${this.module}></sw-verbunden>
      ${e.tipp&&!t?n`<sw-tipp slot="seite">${e.tipp}</sw-tipp>`:d}
    </sw-modulseite>`}};Ge.properties={daten:{attribute:!1},module:{attribute:!1},anordnung:{type:String}},Ge.styles=h`
    :host { display: block; }
    .tr svg { display: block; width: 100%; height: auto; overflow: visible; }
    .tr text { font: var(--sw-schrift-klein); fill: var(--sw-leise); }
    .tr text.w { font-weight: 700; fill: var(--sw-text); }
    .tr .fu { margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .vb { display: grid; gap: 12px; }
    .vb .z { display: grid; grid-template-columns: 30px minmax(0, 1fr) minmax(60px, 30%); gap: 10px; align-items: center; font: var(--sw-schrift-text); }
    .vb small { display: block; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .vb u { display: block; height: 6px; border-radius: 3px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .vb u span { display: block; height: 100%; border-radius: 3px; background: var(--sw-fuell-info); }
    .zs { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; }
    .lg { display: grid; gap: 8px; font: var(--sw-schrift-klein); }
    .lg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
    .lg b { float: right; font-variant-numeric: tabular-nums; }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); padding: 4px 0; }
    .hw { font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 8px; }
    .heute { all: unset; cursor: pointer; font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-akzent); padding: 0 6px; }
  `;c("sw-energie",Ge);var ui=[{wert:"day",text:"Tag"},{wert:"week",text:"Woche"},{wert:"month",text:"Monat"},{wert:"year",text:"Jahr"}],As=["var(--sw-sonne)","var(--sw-gut)","var(--sw-schlecht)"],Ss={laeuft:["gut","läuft"],fertig:["akzent","fertig"],bereit:["neutral","bereit"],dauer:["neutral","Dauerverbraucher"],leer:["neutral","keine Daten"]},fi=r=>new Date(r).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}),Fe=class extends H{constructor(){super(),this.modul="gs",this.daten=null,this.module=null,this.anordnung="auto"}_los(e,t=""){x(this,"sw-navigiere",{act:e,k:t})}_geraet(e){let t=e.mix[0]+e.mix[1]+e.mix[2],[s,i]=Ss[e.zustand]||Ss.bereit;return n`<button class="g ${e.zustand}" data-id=${e.id} aria-label=${`${e.name}: ${i}. Geräte-Seite öffnen`} @click=${()=>this._los("gsdet",e.id)}>
      <div class="k"><span class="bild" aria-hidden="true"><sw-symbol name=${e.symbol} groesse="40"></sw-symbol></span>
        <span><b>${e.name}</b><small><sw-chip art=${s} punkt>${i}</sw-chip><span>${e.jetzt}</span></small></span></div>
      <div class="mx" role="img" aria-label=${t>0?`Sonne ${Math.round(e.mix[0]/t*100)} %, Akku ${Math.round(e.mix[1]/t*100)} %, Netz ${Math.round(e.mix[2]/t*100)} %`:"noch keine Daten"}>
        ${t>0?e.mix.map((a,o)=>n`<i style="width:${a/t*100}%;background:${As[o]}"></i>`):d}</div>
      ${e.rest?n`<div class="rest">${e.rest.text}<u><i style="width:${Math.round(e.rest.anteil*100)}%"></i></u></div>`:d}
      <div class="zl"><span><b>${e.kwh}</b> kWh</span><span>Kosten <b>${e.kosten}</b></span><span>gespart <b>${e.gespart}</b></span></div>
      ${e.rat?n`<div class="rat">${e.rat}</div>`:d}
    </button>`}_fenster(e){let t=e.geraete.filter(o=>o.fenster),s=e.tag,i=s.bis-s.von,a=o=>Math.max(0,Math.min(100,(o-s.von)/i*100));return t.length?n`<div class="fw" role="list">${t.map(o=>{let l=o.fenster;return n`<div class="fz" role="listitem"><sw-symbol name=${o.symbol} groesse="26"></sw-symbol><b>${o.name}<small>${l.text}</small></b>
        <div class="bahn" role="img" aria-label=${`${o.name}: ${l.text}`}><i style="left:${a(l.von)}%;width:${Math.max(2,a(l.bis)-a(l.von))}%"></i>${s.jetzt!=null&&!l.morgen?n`<em style="left:${a(s.jetzt)}%"></em>`:d}</div>
        <button class="er ${l.erinnert?"an":""}" aria-pressed=${l.erinnert?"true":"false"} @click=${()=>this._los("gsrem",o.id)}>${l.erinnert?"✓ erinnert":`${l.morgen?"morgen ":""}${fi(l.von)} erinnern`}</button></div>`})}<div class="sk" aria-hidden="true"><span>6 Uhr</span><span>10</span><span>14</span><span>18</span><span>22 Uhr</span></div></div>`:n`<div class="leer">Gerade gibt es keine Empfehlung – alle Geräte laufen, sind fertig oder laufen dauernd.</div>`}zeichne(){let e=this.daten,t=this.anordnung==="wand";if(!e||e.status==="laedt")return n`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz="Lade Gerätestrom …"><sw-kennzahl zustand="laedt" titel="Geräte"></sw-kennzahl></sw-modulseite>`;if(e.status==="leer")return n`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz="Woher der Strom für Waschmaschine, Trockner und Co. kommt – und was er kostet.">
        <sw-bereich zustand="leer" symbol="washer" titel="Noch kein Gerät eingerichtet" text="Je Gerät ein Leistungssensor: Dann siehst du Sonne, Akku und Netz je Durchlauf, Kosten, Ersparnis und die beste Startzeit."
          aktion=${e.admin?"Gerät hinzufügen":""} @sw-aktion=${()=>this._los("gsset")}></sw-bereich></sw-modulseite>`;let s=e.mixSumme,i=s[0]+s[1]+s[2];return n`<sw-modulseite modul="gs" symbol="plug" titel="Gerätestrom" satz=${e.satz} ?einstellungen=${e.admin} ?ohne-titel=${t} anordnung=${t?"wand":"auto"} @sw-einstellungen=${()=>this._los("n2sa0","gs|gsset")}>
      <sw-umschalter slot="steuerung" beschriftung="Zeitraum" .optionen=${ui} wert=${e.zeitraum} @sw-wechsel=${a=>this._los("gsrange",a.detail.wert)}></sw-umschalter>
      <sw-blaettern slot="steuerung" text=${e.periode} ?ende=${e.ende} @sw-blaettern=${a=>this._los("gsoff",String(a.detail.schritt))}></sw-blaettern>
      ${e.ende?d:n`<button slot="steuerung" class="heute" @click=${()=>this._los("gsoff","0")}>Heute</button>`}
      <sw-bilanz slot="bilanz" .werte=${e.bilanz}></sw-bilanz>
      <sw-karte titel=${`Geräte · ${e.periode}`} ?fuellen=${t}>${e.hinweis?n`<div class="hw">${e.hinweis}</div>`:d}<div class="gr">${e.geraete.map(a=>this._geraet(a))}</div></sw-karte>
      <sw-karte slot="details" titel=${e.verlauf?e.verlauf.titel:"Woher der Strom kam"}>
        ${e.verlauf?n`<sw-diagramm typ="balken" gestapelt einheit="kWh" hoehe="190" dezimal="2" .beschriftungen=${t?e.verlauf.beschriftungen.map(a=>a.length>7?a.slice(0,6)+"…":a):e.verlauf.beschriftungen} .reihen=${e.verlauf.reihen}></sw-diagramm>`:n`<div class="leer">Noch keine Durchläufe in diesem Zeitraum.</div>`}
      </sw-karte>
      <sw-karte slot="details" titel="Bestes Startfenster · 6–22 Uhr">${this._fenster(e)}</sw-karte>
      <sw-karte slot="seite" titel=${`Herkunft · ${e.periode}`}><div class="zs">
        <sw-ring wert=${e.eigen??0} art="sonne" groesse="96" text=${e.eigen==null?"–":`${Math.round(e.eigen)} %`} beschriftung=${`eigener Strom ${e.eigen==null?"–":Math.round(e.eigen)} %`}></sw-ring>
        <div class="lg">${["Sonne","Akku","Netz"].map((a,o)=>n`<span><i style="background:${As[o]}"></i>${a} <b>${i>0?Math.round(s[o]/i*100):0} %</b></span>`)}<span style="color:var(--sw-leise)">eigener Strom = Sonne + Akku</span></div></div></sw-karte>
      ${e.akku?n`<sw-karte slot="seite" titel="Akku-Strom kostet"><div class="ak"><b>${e.akku.ct}</b><small>ct/kWh</small><p>${e.akku.text}</p></div></sw-karte>`:d}
      <sw-verbunden slot="seite" .eintraege=${e.verbunden} .module=${this.module}></sw-verbunden>
      ${e.tipp&&!t?n`<sw-tipp slot="seite">${e.tipp}</sw-tipp>`:d}
    </sw-modulseite>`}};Fe.properties={daten:{attribute:!1},module:{attribute:!1},anordnung:{type:String}},Fe.styles=h`
    :host { display: block; }
    .gr { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
    .g { all: unset; box-sizing: border-box; cursor: pointer; display: grid; gap: 10px; padding: 14px; border-radius: var(--sw-rund-karte);
      background: var(--sw-glas-scheibe); border: 1px solid var(--sw-glas-rand); transition: border-color var(--sw-zeit-schnell); }
    .g:hover { border-color: var(--sw-linie2); }
    .g:focus-visible { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
    .g.laeuft { border-color: color-mix(in srgb, var(--sw-gut) 45%, transparent); background: color-mix(in srgb, var(--sw-gut) 9%, var(--sw-glas-scheibe)); }
    .k { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 12px; align-items: center; }
    .bild { width: 52px; height: 52px; border-radius: 14px; display: grid; place-items: center; background: var(--sw-flaeche2); }
    .k b { display: block; font: var(--sw-schrift-abschnitt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .k small { display: flex; gap: 8px; align-items: center; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: 2px; min-width: 0; }
    .k small span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mx { display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: var(--sw-flaeche3); }
    .mx i { display: block; height: 100%; }
    .zl { display: flex; justify-content: space-between; gap: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .zl b { color: var(--sw-text); font-variant-numeric: tabular-nums; }
    .rest { font: var(--sw-schrift-klein); color: var(--sw-gut); }
    .rest u { display: block; height: 4px; margin-top: 4px; border-radius: 2px; background: var(--sw-flaeche3); text-decoration: none; overflow: hidden; }
    .rest u i { display: block; height: 100%; background: var(--sw-fuell-gut); }
    .rat { font: var(--sw-schrift-klein); color: var(--sw-sonne); }
    /* Startfenster */
    .fw { display: grid; gap: 8px; }
    .fz { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; grid-template-areas: "s n e" "b b b"; gap: 6px 10px; align-items: center; font: var(--sw-schrift-klein); }
    .fz sw-symbol { grid-area: s; } .fz b { grid-area: n; } .fz .er { grid-area: e; } .fz .bahn { grid-area: b; }
    .fz small { color: var(--sw-leise); font-weight: 500; margin-left: 6px; }
    .fz b { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; }
    .bahn { position: relative; height: 22px; border-radius: 6px; background: var(--sw-flaeche2); }
    .bahn i { position: absolute; top: 3px; bottom: 3px; border-radius: 5px; background: color-mix(in srgb, var(--sw-sonne) 55%, transparent); border: 1px solid var(--sw-sonne); box-sizing: border-box; }
    .bahn em { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--sw-akzent); }
    .er { all: unset; cursor: pointer; font: var(--sw-schrift-klein); font-weight: 700; color: var(--sw-akzent); padding: 4px 8px; border-radius: 8px; border: 1px solid var(--sw-linie2); white-space: nowrap; }
    .er.an { color: var(--sw-gut); border-color: color-mix(in srgb, var(--sw-gut) 40%, transparent); }
    .er:focus-visible { outline: 2px solid var(--sw-akzent); }
    .sk { display: flex; justify-content: space-between; font: var(--sw-schrift-klein); color: var(--sw-leise); margin-top: -2px; }
    .zs { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; }
    .lg { display: grid; gap: 8px; font: var(--sw-schrift-klein); }
    .lg i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
    .lg b { float: right; font-variant-numeric: tabular-nums; }
    .ak b { font: var(--sw-schrift-anzeige); font-size: 28px; } .ak small { font: var(--sw-schrift-text); color: var(--sw-leise); margin-left: 4px; }
    .ak p { margin: 4px 0 0; font: var(--sw-schrift-klein); color: var(--sw-leise); }
    .leer { color: var(--sw-leise); font: var(--sw-schrift-text); }
    .heute { all: unset; cursor: pointer; font: var(--sw-schrift-text); font-weight: 600; color: var(--sw-akzent); padding: 0 6px; }
    .hw { font: var(--sw-schrift-klein); color: var(--sw-warnung); margin-bottom: 4px; }
  `;c("sw-geraete",Fe);var qe=class{constructor(e,t){this.host=e;this.ids=t;e.addController(this)}hostConnected(){this.neu()}hostDisconnected(){this.ab?.(),this.ab=void 0}neu(){this.ab?.(),this.ab=W.beobachte(this.ids(),()=>this.host.requestUpdate())}zustand(e){return W.zustand(e)}wert(e){return W.zustand(e)?.state}},Ze=class{constructor(e,t){this.host=e;this.modul=t;e.addController(this)}hostConnected(){this.ab=W.abo(this.modul,()=>this.host.requestUpdate())}hostDisconnected(){this.ab?.(),this.ab=void 0}get stand(){return W.stand(this.modul)}get wert(){return this.stand.wert}};var Ms="binary_sensor.strom_waerme_muell_rausstellen";function gi(r){return r==null?"–":r===0?"heute":r===1?"morgen":`in ${r} Tagen`}var gt=class extends H{constructor(){super(...arguments);this.modul="mu";this.aufbauten=0;this.abo=new Ze(this,"muell");this.ent=new qe(this,()=>[Ms])}updated(t){super.updated(t),this.aufbauten++}zeichne(){let t=this.abo.stand,s=(t.wert?.bins||[]).filter(u=>u.days!=null&&u.state!=="skip").sort((u,b)=>(u.days??99)-(b.days??99))[0],i=t.fehler&&!t.wert?"fehler":t.laedt&&!t.wert?"laedt":t.wert&&t.wert.on===!1?"leer":"normal",a=this.ent.zustand(Ms),o=a?.state==="on",l=a?.attributes?.arten||[];return n`
      <sw-kennzahl titel="Nächste Abholung" symbol="bin" art="modul-mu" zustand=${i}
        wert=${s?s.name:""} unter=${s?gi(s.days)+(t.veraltet?" · wird aktualisiert":""):""}
        hinweis=${i==="fehler"?t.fehler||"":"Müllabfuhr ist ausgeschaltet"} aktion=${i==="leer"?"Einrichten":"Erneut versuchen"}></sw-kennzahl>
      <sw-kennzahl titel="Tonne rausstellen" symbol="bin" art=${o?"warnung":"gut"} zustand=${a?"normal":"laedt"}
        wert=${o?"Ja":"Nein"} unter=${o?l.join(", "):"heute nichts"}></sw-kennzahl>
    `}};gt.styles=h`
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--sw-abstand-3); }
  `;c("sw-test-muell",gt);var ne=class ne extends p{constructor(){super(),this.ohneRahmen=!1,this.breit=!1}connectedCallback(){super.connectedCallback();let e=t=>{let s=t>=ne.BREIT;s!==this.breit&&(this.breit=s,this.toggleAttribute("breit",s),this.dispatchEvent(new CustomEvent("sw-breite",{detail:{breit:s},bubbles:!0,composed:!0})))};typeof ResizeObserver<"u"&&(this.ro=new ResizeObserver(t=>e(t[0].contentRect.width)),this.ro.observe(this)),e(this.getBoundingClientRect().width)}disconnectedCallback(){super.disconnectedCallback(),this.ro?.disconnect()}render(){return n`<div class="leiste"><slot name="leiste"></slot></div><div class="kopf"><slot name="kopf"></slot></div><div class="inhalt"><slot></slot></div>`}};ne.properties={ohneRahmen:{type:Boolean,attribute:"ohne-rahmen",reflect:!0},breit:{type:Boolean,reflect:!0}},ne.BREIT=1e3,ne.styles=h`
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto 1fr; grid-template-areas: "leiste kopf" "leiste inhalt"; min-height: 100%; }
    .leiste { grid-area: leiste; min-width: 0; }
    .kopf { grid-area: kopf; min-width: 0; }
    .inhalt { grid-area: inhalt; min-width: 0; display: block; }
    :host([ohne-rahmen]) .leiste, :host([ohne-rahmen]) .kopf, :host(:not([breit])) .leiste, :host(:not([breit])) .kopf { display: none; }
  `;var mt=ne;c("sw-huelle",mt);var Ts="sw_n2_leiste_klein",ae=class extends p{constructor(){super();let e=!1;try{e=localStorage.getItem(Ts)==="1"}catch{}this.klein=e}geh(e,t=""){x(this,"sw-navigiere",{act:e,k:t,seite:e!=="n2info"})}umschalten(){this.klein=!this.klein;try{localStorage.setItem(Ts,this.klein?"1":"0")}catch{}}eintrag(e,t,s=e.id){return n`<button class="e ${e.aktiv?"on":""}" style="--c:${e.farbe}" @click=${()=>this.geh(t,s)}
      title=${e.name} aria-label=${e.name+(e.punkt?" – neue Meldung":"")} aria-current=${e.aktiv?"page":"false"}>
      <span class="s" aria-hidden="true">${P(e.symbol)}</span><span class="t">${e.kurz}</span>${e.punkt?n`<em style="background:${e.punkt}"></em>`:d}</button>`}render(){let e=this.daten;return e?n`<nav aria-label="Seiten">
      <button class="logo" @click=${()=>this.geh("n2info")} title=${"Strom & Wärme · "+e.version} aria-label="Info zu Strom &amp; Wärme"><img src=${e.logo} alt="" draggable="false"><i>N</i></button>
      ${e.heute?this.eintrag(e.heute,"mdgo","st"):d}
      <div class="trenn"></div>
      ${e.favoriten.length?n`<div class="tag">FAVORITEN</div>`:d}
      ${e.favoriten.map(t=>this.eintrag(t,"mdgo"))}
      ${e.aktuell?n`<div class="trenn"></div>${this.eintrag(e.aktuell,"mdgo")}`:d}
      ${this.eintrag({id:"alle",name:`Alle ${e.alle.anzahl} Module`,kurz:`Alle ${e.alle.anzahl}`,farbe:"var(--sw-akzent)",symbol:e.alle.symbol,aktiv:e.alle.offen},"mdrall")}
      <div class="luft"></div>
      ${e.unten.map(t=>this.eintrag(t,t.id))}
      <button class="zu" @click=${()=>this.umschalten()} aria-label=${this.klein?"Leiste ausklappen":"Leiste einklappen"} title=${this.klein?"Ausklappen":"Einklappen"}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </nav>`:d}};ae.properties={daten:{attribute:!1},klein:{type:Boolean,reflect:!0}},ae.styles=[k,h`
    :host { display: block; position: sticky; top: 12px; margin: 12px 0 12px 12px; height: calc(100vh - 24px); height: calc(100dvh - 24px); box-sizing: border-box; width: 88px;
      ${C} border-radius: 24px; overflow: hidden; transition: width var(--sw-zeit-normal) ease; }
    :host([klein]) { width: 64px; }
    nav { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 12px 0 8px; box-sizing: border-box; overflow-y: auto; scrollbar-width: none; }
    nav::-webkit-scrollbar { display: none; }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .logo { position: relative; width: 48px; height: 48px; border-radius: 14px; margin-bottom: 5px; flex: none; }
    .logo img { width: 100%; height: 100%; border-radius: 14px; display: block; }
    .logo i { position: absolute; right: -4px; bottom: -4px; width: 18px; height: 18px; border-radius: 50%; background: var(--sw-info); color: var(--sw-auf-info);
      border: 2px solid var(--sw-blatt); font: 800 10px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; box-sizing: content-box; }
    :host([klein]) .logo { width: 40px; height: 40px; border-radius: 12px; }
    .e { position: relative; width: 70px; min-height: 54px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 3px; padding: 5px 2px; color: var(--sw-leise); font: 600 10.5px/1.15 var(--sw-schrift-familie); text-align: center; flex: none;
      transition: background var(--sw-zeit-schnell), color var(--sw-zeit-schnell); }
    .e:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .e.on { ${E} border-radius: 18px; }
    .e .s { width: 30px; height: 30px; display: grid; place-items: center; }
    .e .s svg { width: 30px; height: 30px; }
    .e span.t { max-width: 68px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: none; }
    .e em { position: absolute; top: 6px; right: 14px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--sw-blatt); font-style: normal; }
    :host([klein]) .e { width: 50px; min-height: 46px; }
    :host([klein]) .e span.t { display: none; }
    :host([klein]) .e em { right: 6px; }
    .trenn { width: 40px; height: 1px; background: var(--sw-linie2); margin: 4px 0; flex: none; }
    .tag { font: 700 8.5px/1 var(--sw-schrift-familie); letter-spacing: .12em; color: var(--sw-leiser); margin: 4px 0 2px; flex: none; }
    :host([klein]) .tag { display: none; }
    .luft { flex: 1; min-height: 4px; }
    .zu { width: 36px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--sw-leiser); flex: none; margin-top: 4px; }
    .zu:hover { background: var(--sw-flaeche2); color: var(--sw-text); }
    .zu svg { transition: transform var(--sw-zeit-normal); }
    :host([klein]) .zu svg { transform: rotate(180deg); }
  `];c("sw-seitenleiste",ae);var Cs=[["lebendig","Lebendig","Alles an: Advent und Schmuck überall, Neuigkeiten und erste Fragen als Fenster, Sponsor-Hinweise."],["ruhig","Ruhig","Neues sammelt sich in der Glocke, Schmuck nur auf der Startseite, Bewegung dezent, erste Fragen nach drei Tagen."],["wichtig","Nur Wichtiges","Nur Warnungen und Alarme. Keine Hinweise, keine Neuigkeiten, keine Bewegung."]],oe=class extends p{constructor(){super(),this.offen="",this.reiter=""}connectedCallback(){super.connectedCallback(),this._zu=e=>{this.offen&&!e.composedPath().includes(this)&&(this.offen="")},this._esc=e=>{e.key==="Escape"&&this.offen&&(this.offen="")},document.addEventListener("pointerdown",this._zu,!0),document.addEventListener("keydown",this._esc)}disconnectedCallback(){super.disconnectedCallback(),this._zu&&document.removeEventListener("pointerdown",this._zu,!0),this._esc&&document.removeEventListener("keydown",this._esc)}zentrale(e,t){let s=[["wichtig","Wichtig",e.wichtig.length],["hinweise","Hinweise",e.hinweise.length],["neu","Neuigkeiten",e.neu.length],["verlauf","Verlauf",0]],i=l=>n`<div class="zr"><i style="background:${l.farbe}"></i>
      <button class="tx" @click=${()=>this.geh(l.act,l.k,l.act==="mdgo")}><b>${l.quelle}</b><span>${l.text}</span></button>
      ${l.knopf?n`<button class="kn" @click=${()=>this.geh(l.act,l.k)}>${l.knopf}</button>`:d}</div>`,a={wichtig:"Nichts Dringendes.",hinweise:"Keine Hinweise – alles in Ordnung.",neu:"Nichts Neues.",verlauf:"Noch nichts gemeldet."},o=t==="verlauf"?e.verlauf.map(l=>n`<div class="zr ${l.offen?"":"erl"}"><i style="background:${l.farbe}"></i><div class="tx"><b>${l.quelle}${l.offen?"":" · erledigt"}</b><span>${l.text}</span></div><time>${l.zeit}</time></div>`):(t==="wichtig"?e.wichtig:t==="hinweise"?e.hinweise:e.neu).map(i);return n`<div class="pop z" role="dialog" aria-label="Mitteilungen">
      <div class="rt" role="tablist">${s.map(([l,u,b])=>n`<button role="tab" class="${l===t?"on":""} ${l==="wichtig"&&b?"w":""}" aria-selected=${l===t} @click=${()=>{this.reiter=l}}>${u}${b?n`<i>${b}</i>`:d}</button>`)}</div>
      ${o.length?o:n`<div class="leer">${a[t]}</div>`}
      ${t==="hinweise"&&e.hinweise.length?n`<button class="lnk" @click=${()=>this.geh("mdgo","st",!0)}>Alle Hinweise auf der Startseite ›</button>`:d}</div>`}zeigeInfo(){this.offen="profil"}geh(e,t="",s=!1){this.offen="",x(this,"sw-navigiere",{act:e,k:t,seite:s})}render(){let e=this.daten;if(!e)return d;let t=e.zentrale,s=t.wichtig.length+t.hinweise.length+t.neu.length,i=t.wichtig.length,a=this.reiter||(t.wichtig.length?"wichtig":t.hinweise.length?"hinweise":t.neu.length?"neu":"verlauf");return n`<header>
      <div class="t">${e.symbol?n`<span class="s" aria-hidden="true">${P(e.symbol)}</span>`:d}<div><b>${e.titel}</b>${e.unter?n`<small>${e.unter}</small>`:d}</div></div>
      <button class="such" @click=${()=>this.geh("n2suche","",!0)} aria-label="Suchen (Strg+K)">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        Suchen oder Befehl …<kbd>Strg K</kbd></button>
      <div class="r">
        ${e.aktionen.map(o=>n`<button class="akt ${o.haupt?"haupt":""}" @click=${()=>this.geh(o.act,o.k||"")}>${o.text}</button>`)}
        ${e.chip?n`<button class="chip" @click=${()=>this.geh(e.chip.act,e.chip.k)} title="Jetzt neu laden">↻ ${e.chip.text}</button>`:d}
        ${e.wetter?n`<button class="wx" @click=${()=>this.geh(e.wetter.act,e.wetter.k,!0)} aria-label=${"Wetter: "+e.wetter.text}>${P(e.wetter.symbol)}${e.wetter.text}</button>`:d}
        <button class="ib ${this.offen==="glocke"?"auf":""}" @click=${()=>{this.offen=this.offen==="glocke"?"":"glocke",this.reiter=""}} aria-label=${"Meldungen"+(s?": "+s:"")} aria-expanded=${this.offen==="glocke"} style=${i?"--sw-warnung: var(--sw-schlecht)":""}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${s?n`<em>${s}</em>`:d}</button>
        <button class="av ${this.offen==="profil"?"auf":""}" @click=${()=>{this.offen=this.offen==="profil"?"":"profil"}} aria-label="Profil und Info" aria-expanded=${this.offen==="profil"}>${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</button>
      </div>
      ${this.offen==="glocke"?this.zentrale(t,a):d}
      ${this.offen==="profil"?n`<div class="pop" role="dialog" aria-label="Profil und Info">
        <div class="wer"><span class="av" aria-hidden="true">${(e.profil.name||"?").trim().charAt(0).toUpperCase()}</span>${e.profil.name}</div>
        ${e.profil.menue.map(o=>n`<button class="mz" @click=${()=>this.geh(o.act,o.k||"")}><span class="s" aria-hidden="true">${P(o.symbol||"")}</span>${o.text}</button>`)}
        <div class="ru"><h5>RUHIGER MODUS</h5><div class="w" role="radiogroup" aria-label="Ruhiger Modus">${Cs.map(([o,l])=>n`<button role="radio" aria-checked=${e.ruhe===o} class=${e.ruhe===o?"on":""} @click=${()=>x(this,"sw-navigiere",{act:"n2ruhe",k:o})}>${l}</button>`)}</div>
          <p>${Cs.find(o=>o[0]===e.ruhe)?.[2]||""}</p></div>
        <div class="info">${e.profil.info.map(([o,l])=>n`<span>${o}</span><b>${l}</b>`)}</div>
        <button class="lnk" @click=${()=>this.geh("mver")}>Änderungen ansehen ›</button></div>`:d}
    </header>`}};oe.properties={daten:{attribute:!1},offen:{state:!0},reiter:{state:!0}},oe.styles=[k,h`
    :host { display: block; position: sticky; top: 12px; z-index: 5; margin: 12px 14px 0; }
    header { height: 64px; box-sizing: border-box; display: flex; align-items: center; gap: 14px; padding: 0 22px;
      ${C} border-radius: 22px; color: var(--sw-text); font-family: var(--sw-schrift-familie); }
    button { all: unset; box-sizing: border-box; cursor: pointer; }
    .t { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 0 1 auto; }
    .t .s { width: 34px; height: 34px; display: grid; place-items: center; flex: none; }
    .t .s svg { width: 34px; height: 34px; }
    .t div { min-width: 0; }
    .t b { display: block; font: 700 17px/1.2 var(--sw-schrift-familie); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .t small { display: block; font: 500 12.5px/1.3 var(--sw-schrift-familie); color: var(--sw-leise); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .such { flex: 0 1 380px; margin: 0 auto; height: 38px; border-radius: 12px; ${E}
      display: flex; align-items: center; gap: 9px; padding: 0 12px; font: 500 13.5px var(--sw-schrift-familie); min-width: 160px; }
    .such:hover { border-color: var(--sw-akzent); }
    .such kbd { margin-left: auto; font: 600 11px var(--sw-schrift-familie); border: 1px solid var(--sw-linie2); border-radius: 6px; padding: 1px 6px; color: var(--sw-leise); }
    .r { display: flex; align-items: center; gap: 8px; flex: none; }
    .akt { height: 36px; padding: 0 14px; border-radius: 12px; ${E} font: 600 13px var(--sw-schrift-familie); display: flex; align-items: center; }
    .akt:hover, .wx:hover, .ib:hover { filter: brightness(1.06); }
    .akt.haupt { ${ht} }
    .wx { height: 36px; padding: 0 12px 0 6px; border-radius: 999px; ${E} display: flex; align-items: center; gap: 6px; font: 600 13px var(--sw-schrift-familie); }
    .wx svg { width: 24px; height: 24px; }
    .ib { position: relative; width: 38px; height: 38px; border-radius: 12px; ${E} display: grid; place-items: center; }
    .ib.auf { outline: 2px solid var(--sw-akzent); }
    .ib em { position: absolute; top: -6px; right: -6px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: 9px; background: var(--sw-warnung);
      color: var(--sw-auf-warnung); font: 800 10.5px/18px var(--sw-schrift-familie); text-align: center; font-style: normal; }
    .av { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #4f46e5, #0f766e); display: grid; place-items: center;
      font: 700 14px var(--sw-schrift-familie); color: #fff; }
    .av.auf { outline: 2px solid var(--sw-akzent); outline-offset: 2px; }
    .pop { position: absolute; top: 72px; right: 18px; width: 340px; max-height: min(70vh, 520px); overflow: auto; z-index: 20; box-sizing: border-box;
      ${G} border-radius: var(--sw-rund-karte);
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
    .rt button.on { ${E} }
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
    .ru .w button.on { ${E} }
    .ru p { margin: 6px 2px 0; font: 500 12px/1.4 var(--sw-schrift-familie); color: var(--sw-leise); }
    .info { margin-top: 6px; padding: 8px; border-top: 1px solid var(--sw-linie); display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font: 500 12.5px var(--sw-schrift-familie); }
    .info span { color: var(--sw-leise); }
    .info b { text-align: right; font-weight: 600; }
  `];c("sw-kopf",oe);var le=class extends p{constructor(){super();this.vorher=null;this._sicht=()=>{let t=window.visualViewport;!t||!this.offen||(this.style.setProperty("--vvh",`${Math.round(t.height)}px`),this.style.setProperty("--vvo",`${Math.round(t.offsetTop)}px`))};this._taste=t=>{if((t.ctrlKey||t.metaKey)&&!t.altKey&&t.key.toLowerCase()==="k"){let s=this.getRootNode().host;if(s&&s.offsetParent===null&&getComputedStyle(s).position!=="fixed")return;t.preventDefault(),this.offen?this.zu():this.auf()}};this.offen=!1,this.q="",this.wahl=0}get schmal(){return window.innerWidth<=640}sicht(t){let s=window.visualViewport;if(s){for(let i of["resize","scroll"])s.removeEventListener(i,this._sicht),t&&s.addEventListener(i,this._sicht);t?this._sicht():(this.style.removeProperty("--vvh"),this.style.removeProperty("--vvo"))}}connectedCallback(){super.connectedCallback(),document.addEventListener("keydown",this._taste)}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("keydown",this._taste),this.sicht(!1)}auf(t=""){this.vorher=this.getRootNode().activeElement||document.activeElement,this.q=t,this.wahl=0,this.offen=!0,this.sicht(!0),this.updateComplete.then(()=>this.renderRoot.querySelector("input")?.focus())}zu(){this.offen=!1,this.sicht(!1);try{this.vorher?.focus?.()}catch{}}flach(t){return t.flatMap(s=>s.treffer)}geh(t){this.zu(),x(this,"sw-navigiere",{act:t.act,k:t.k||"",seite:!!t.seite})}taste(t,s){t.key==="Escape"?(t.preventDefault(),this.zu()):t.key==="ArrowDown"?(t.preventDefault(),this.wahl=Math.min(s.length-1,this.wahl+1),this.sichtbar()):t.key==="ArrowUp"?(t.preventDefault(),this.wahl=Math.max(0,this.wahl-1),this.sichtbar()):t.key==="Enter"&&s[this.wahl]&&(t.preventDefault(),this.geh(s[this.wahl]))}sichtbar(){this.updateComplete.then(()=>this.renderRoot.querySelector(".t.w")?.scrollIntoView({block:"nearest"}))}render(){if(!this.offen)return d;let t=[];try{t=(this.quelle?.(this.q.trim())||[]).filter(a=>a.treffer.length)}catch(a){console.error("[next2] Suche",a)}let s=this.flach(t),i=0;return n`<div class="hg" @click=${()=>this.zu()}></div>
      <div class="f" role="dialog" aria-modal="true" aria-label="Suche">
        <div class="k"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input type="text" .value=${this.q} placeholder="Suchen oder Befehl … z. B. „Auto bis 7 Uhr laden“" aria-label="Suchen" autocomplete="off" enterkeyhint="search"
            role="combobox" aria-expanded="true" aria-controls="ergebnis" aria-activedescendant=${s.length?`t${this.wahl}`:""}
            @input=${a=>{this.q=a.target.value,this.wahl=0}} @keydown=${a=>this.taste(a,s)}>
          <button class="zu" @click=${()=>this.zu()} aria-label="Suche schließen">${this.schmal?"Schließen":"Esc"}</button></div>
        <div class="l" id="ergebnis" role="listbox">
          ${t.length?t.map(a=>n`<h5>${a.titel}</h5>${a.treffer.map(o=>{let l=i++;return n`<button class="t ${l===this.wahl?"w":""}" id=${"t"+l} role="option" aria-selected=${l===this.wahl}
              @click=${()=>this.geh(o)} @mousemove=${()=>{this.wahl!==l&&(this.wahl=l)}}>
              <span class="s" aria-hidden="true">${o.symbol?P(o.symbol):d}</span><span class="x"><b>${o.text}</b>${o.unter?n`<small>${o.unter}</small>`:d}</span><kbd>↵</kbd></button>`})}`):n`<div class="leer">Nichts gefunden für „${this.q}“.<br>Versuch es mit einem anderen Wort, zum Beispiel Preis, Batterie, Wetter oder Sommer.</div>`}
        </div>
        <div class="fuss"><span>↑ ↓ auswählen</span><span>↵ öffnen</span><span>Esc schließen</span></div>
      </div>`}};le.properties={offen:{type:Boolean,reflect:!0},q:{state:!0},wahl:{state:!0}},le.styles=[k,h`
    :host { display: none; }
    :host([offen]) { display: block; position: fixed; inset: 0; z-index: 50; font-family: var(--sw-schrift-familie); color: var(--sw-text); }
    .hg { position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .f { position: absolute; left: 50%; top: 10vh; transform: translateX(-50%); width: min(640px, calc(100vw - 32px)); max-height: 72vh; display: flex; flex-direction: column;
      ${G} border-radius: 18px; overflow: hidden; }
    @media (max-width: 640px) { .f { inset: 0; left: 0; top: 0; transform: none; width: 100%; max-height: none; height: 100%; border-radius: 0; border: 0;
      /* iPhone: Die Seite reicht unter die Statusleiste – das Suchfeld beginnt darunter (N6.7c) */
      box-sizing: border-box; padding-top: max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px)); }
      :host([offen]) { bottom: auto; height: var(--vvh, 100%); top: var(--vvo, 0px); } .k button.zu { padding: 9px 12px; font-size: 13px; border-radius: 10px; color: var(--sw-text); } }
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
  `];c("sw-suche",le);var mi=["einstellungen","labs","lounge","store","ort"],bi=/^[a-z][a-z0-9_]{0,31}$/;function Ke(r){let e=String(r||"").split(/[?#]/)[0].split("/").filter(Boolean);return e.length?e[0]==="m"&&e[1]&&bi.test(e[1])?{art:"modul",id:e[1]}:mi.includes(e[0])&&e.length===1?{art:e[0]}:null:null}function Rs(r){return r.art==="modul"?`/m/${r.id}`:`/${r.art}`}function Ls(r,e){return!!r&&!!e&&r.art===e.art&&(r.art!=="modul"||r.id===e.id)}var bt=class{constructor(){this.aktuell=null;this.wechsel=0}ausRoute(e){let t=Ke(e?.path);return!t||Ls(t,this.aktuell)?null:(this.aktuell=t,t)}melde(e,t,s=!1){let i=(e||"").replace(/\/$/,"")+Rs(t);if(this.aktuell=t,!(typeof location>"u"||location.pathname===i||!e)){s=s||!Ke(location.pathname.slice(e.length));try{s?history.replaceState(history.state,"",i):history.pushState(null,"",i),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:s}})),this.wechsel++}catch{}}}},Ot=new bt;function I(r){return String(r||"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss").replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u").replace(/\s+/g," ").trim()}var Q=r=>String(r).padStart(2,"0");function jt(r){let e=I(r),t=/\bhalb (\d{1,2})\b/.exec(e);if(t){let s=(+t[1]+23)%24;return`${Q(s)}:30`}return t=/\bviertel nach (\d{1,2})\b/.exec(e),t&&+t[1]<24?`${Q(+t[1])}:15`:(t=/\bviertel vor (\d{1,2})\b/.exec(e),t&&+t[1]<25?`${Q((+t[1]+23)%24)}:45`:(t=/\b(\d{1,2})[:.](\d{2})\b/.exec(e),t&&+t[1]<24&&+t[2]<60?`${Q(+t[1])}:${t[2]}`:(t=/\b(\d{1,2}) ?uhr(?: (\d{1,2}))?\b/.exec(e),t&&+t[1]<24&&(!t[2]||+t[2]<60)?`${Q(+t[1])}:${Q(+(t[2]||0))}`:(t=/\b(\d{1,2})h\b/.exec(e),t&&+t[1]<24?`${Q(+t[1])}:00`:null))))}function It(r){let e=I(r),t=/\b(\d{1,3}) ?(?:%|prozent)/.exec(e)||/\bauf (\d{1,3})\b(?! ?uhr)(?!:)/.exec(e);if(!t)return null;let s=+t[1];return s>=10&&s<=100?s:null}function Vt(r){let e=I(r),t=/\b(\d+)\b/.exec(e);if(t)return+t[1];let s=["null","eins","zwei","drei","vier","funf","sechs","sieben","acht","neun","zehn","elf","zwolf"],i=e.split(" ").find(a=>s.includes(a)||a==="eine"||a==="einen"||a==="ein");return i?i.startsWith("ein")?1:s.indexOf(i):null}function Gt(r,...e){let t=I(r).split(" ");return e.every(s=>s.some(i=>{let a=I(i);return a.includes(" ")?I(r).includes(a):t.some(o=>o.startsWith(a))}))}var de=class extends p{constructor(){super(),this.offen=!1,this.laeuft=!1}render(){let e=this.daten;return e?n`<sw-blatt ?offen=${this.offen} titel=${e.titel} @sw-schliessen=${()=>{this.offen=!1,x(this,"sw-schliessen")}}>
      ${e.symbol?n`<span slot="symbol" class="s">${P(e.symbol)}</span>`:d}
      ${e.laedt?n`<div class="laedt">Wird gerechnet …</div>`:n`<div class="z">${e.zeilen.map(([t,s])=>n`<span>${t}</span><b>${s}</b>`)}</div>`}
      ${e.fehler?n`<p class="h f">${e.fehler}</p>`:e.hinweis?n`<p class="h">${e.hinweis}</p>`:d}
      <div slot="fuss" class="fuss">
        <sw-knopf art="leise" @click=${()=>{this.offen=!1,x(this,"sw-schliessen")}}>Abbrechen</sw-knopf>
        <sw-knopf art="haupt" ?gesperrt=${!!(e.laedt||e.gesperrt||this.laeuft)} @click=${()=>{!e.laedt&&!e.gesperrt&&!this.laeuft&&x(this,"sw-ausfuehren")}}>${this.laeuft?"Läuft …":e.knopf}</sw-knopf>
      </div>
    </sw-blatt>`:d}};de.properties={daten:{attribute:!1},offen:{type:Boolean,reflect:!0},laeuft:{type:Boolean}},de.styles=h`
    .z { display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; padding: 4px 2px 8px; font: 500 14px/1.35 var(--sw-schrift-familie); color: var(--sw-text); }
    .z span { color: var(--sw-leise); }
    .z b { text-align: right; font-weight: 650; }
    .h { margin: 6px 0 0; padding: 10px 12px; border-radius: 12px; background: var(--sw-flaeche2); font: 500 13px/1.45 var(--sw-schrift-familie); color: var(--sw-leise); }
    .f { color: var(--sw-schlecht); background: color-mix(in srgb, var(--sw-schlecht) 10%, transparent); }
    .laedt { padding: 18px 0; color: var(--sw-leise); font: 500 13px var(--sw-schrift-familie); }
    .fuss { display: flex; gap: 10px; justify-content: flex-end; width: 100%; }
    .s { display: inline-grid; place-items: center; width: 28px; height: 28px; }
    .s svg { width: 28px; height: 28px; }
  `;c("sw-befehl",de);var he=class extends p{constructor(){super(),this.name="",this.fehler=[],this.addEventListener("sw-fehler",e=>{let t=e;t.preventDefault(),t.stopPropagation(),Y(t.detail.modul,t.detail.fehler,t.detail.wo);let s=t.detail.fehler;this.fehler=[...this.fehler,{...t.detail,text:String(s?.message||s||"")}]})}neuLaden(){let e=this.fehler;this.fehler=[],e.forEach(t=>{try{t.neu()}catch(s){Y(t.modul,s,"neu laden")}})}render(){if(!this.fehler.length)return n`<slot></slot>`;let e=this.fehler[0].text;return n`<div hidden><slot></slot></div>
      <sw-bereich zustand="fehler" symbol="wrench" titel=${`${this.name||"Dieser Bereich"} hat gerade ein Problem`}
        text="Der Rest läuft weiter. Der Fehler steht im Fehlerprotokoll." aktion="Neu laden" @sw-aktion=${()=>this.neuLaden()}></sw-bereich>
      ${e?n`<small>${e.slice(0,160)}</small>`:d}`}};he.properties={name:{type:String},fehler:{state:!0}},he.styles=h`
    :host { display: block; }
    small { display: block; margin-top: 8px; font: var(--sw-schrift-klein); color: var(--sw-leise); text-align: center; overflow-wrap: anywhere; }
  `;c("sw-fehlergrenze",he);var wi={stufe:"N7",befehle:{uhrzeit:jt,prozent:It,zahl:Vt,enthaelt:Gt,norm:I},huelle:{router:Ot,seiteAusPfad:Ke},tokensCss:ot,tokenNamen:fs,rueckmeldung:Pt,daten:W,SwModul:H,fehlerMelden:Y,messung:M,bildFertig:Bt,messSenden:Ie};globalThis.swNext2=wi;Ut();})();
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
