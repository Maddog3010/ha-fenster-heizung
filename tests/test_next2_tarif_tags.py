"""next2: Einstellungen „Stromtarif“ und „Tags & Karten“ (2027.1.1n30)."""
from __future__ import annotations

import pathlib
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

MOCK = r"""() => { const now=Date.now()/1000, d0=new Date(); d0.setHours(0,0,0,0); const t0=d0/1000;
const A=[["pres_home","fh","Alle Räume auf „Zu Hause“"],["pres_away","fh","Alle Räume auf „Abwesend“"],["pres_vac","fh","Urlaub für mehrere Tage","days"],["person_home","pe","Person ist zu Hause","person"],["lf_here","lf","Entfeuchter steht hier","lfroom"],["lf_off","lf","Entfeuchter heute aus","lfdev"],["lf_tank","lf","Wassertank geleert","lfdev"],["ww_boost","ww","Einmal aufheizen"],["ev_h1","ev","Schnellstart: 1 Stunde voll"],["mu_done","mu","Tonne ist draußen","bin"],["li_off","li","Alle Lampen aus"],["ab_read","ab","Zählerstand erfassen","abmeter"]].map(([k,g,n,arg])=>({k,g,n,arg:arg||null}));
const L=(d,h,m)=>new Date(2026,10,d,h,m)/1000, T="Handy Tobias", ok="Luftentfeuchter steht in Sportzimmer ausgeführt";
const log=[[21,8],[21,4],[20,56],[20,55],[20,34],[20,29],[20,20],[20,15]].map(([h,m])=>({ts:L(5,h,m),id:"04A2",name:"Sportzimmer",reader:T,res:"ok",msg:ok})); log.splice(6,0,{ts:L(5,20,11),id:"82b3",name:"82b325e0-decf",reader:T,res:"unknown",msg:"Unbekannt, nichts getan"});
window.__TG={on:true,cfg:{tags:{"04A2":{name:"Sportzimmer",on:true,act:{k:"lf_here",arg:"d1|r1"},persons:[],fb:{notify:false,tts:false,blink:false},from:"",to:""}},fb:{notify:[],tts:{ent:"",player:""},light:""},quick:[]},actions:A,groups:{fh:"Fenster & Heizung",lf:"Luftentfeuchter",pe:"Personen",ww:"Warmwasser",ev:"Elektroauto",mu:"Müllabfuhr",li:"Licht",ab:"Abrechnungen"},bins:{rest:"Restmüll",bio:"Bio"},confirm:[],ab:{},last:{"04A2":log[0]},log,unknown:[{id:"82b325e0-decf-4c72-b1aa-90ad8c21",ts:L(5,20,11),reader:T}],learn:{active:false,left:0,found:null},now};
el._lfDevs=()=>[{id:"d1",name:"Luftentfeuchter"}]; el._lfDev=(i)=>i==="d1"?{id:"d1",name:"Luftentfeuchter"}:null; el._lfRoomName=(r)=>r==="r1"?"Sportzimmer":"Keller"; el._lf=()=>({rooms:[{id:"r1",name:"Sportzimmer"},{id:"r2",name:"Keller"}]});
const cw=el._hass.callWS.bind(el._hass); window.__wx=[]; const wrap=(m)=>{const t=m.type.replace("fenster_heizung/","");window.__wx.push(JSON.parse(JSON.stringify(m))); if(m.type==="tag/list")return Promise.resolve([{id:'aa-1',name:'Haustür',last_scanned:'2026-12-24T17:02:00Z'},{id:'04A2',name:'x'}]); if(t==="tg_get")return Promise.resolve(window.__TG); if(t==="tg_set"){window.__TG={...window.__TG,cfg:{...window.__TG.cfg,...JSON.parse(JSON.stringify(m.cfg))}};return Promise.resolve(window.__TG);} if(t==="tg_act"){ if(m.act==="neu"){window.__TG={...window.__TG,cfg:{...window.__TG.cfg,tags:{...window.__TG.cfg.tags,"neu-1":{...m.preset,wart:true}}}};return Promise.resolve({...window.__TG,neu:"neu-1"});} if(m.act==="stop"){window.__TG={...window.__TG,learn:{active:false,left:0,found:null}};} if(m.act==="test")return Promise.resolve({...window.__TG,test:{ok:true,msg:"Test ok"}}); return Promise.resolve(m.act==="learn"?(window.__TG={...window.__TG,learn:{active:true,left:30,found:null}}):window.__TG);} if(t==="tarif_get")return Promise.resolve(window.__TF);if(t.startsWith("tarif"))return Promise.reject(1); return cw(m)};
const mk=window.__mkHass; window.__mkHass=(s)=>{const h=mk(s);h.callWS=wrap;return h}; el._hass.callWS=wrap; el._tgxD=window.__TG; el._tgxTs=now*1000;
const series=[];for(let i=0;i<48;i++){const h=i%24;series.push({s:t0+i*3600,d:3600,ct:+(29+3*Math.sin((h-4)/24*6.28)-5*Math.exp(-(((h-13)/2.6)**2))+9*Math.exp(-(((h-18.5)/1.8)**2))).toFixed(2)})}
el._tfD={ts:Date.now()+1e10,d:{src:"tibber",src_name:"Tibber",boerse:false,series,res:3600,found:[{id:"tibber",name:"Tibber",res:"Stunden"},{id:"sensor.epex_spot_data_market_price",name:"EPEX Spot Data Market Price",res:"15 Min.",boerse:true},{id:"sensor.epex_spot_data_total_price",name:"EPEX Spot Data Total Price",res:"15 Min.",boerse:true}],
cfg:{src:"auto",sensor:"",boerse:"auto",add:18.6,vat:19,down:3,up:4,res:"q",win_h:3,sun:true,cmp:{ct:null,base:0},alarm:{to:[],below:{on:false,ct:20},above:{on:false,ct:40},neg:{on:true},tomorrow:{on:false},lead:0,quiet:{on:true,from:22,to:7}}},now:{ct:series[11].ct,lv:"normal"},today:{avg:29.4},
devs:[{id:"g1",name:"Waschmaschine",typ:"wasch",on:true,dur:7200,n:9,by:18,from:null},{id:"g2",name:"Trockner",typ:"trockner",on:true,dur:5400,n:6,by:null,from:null},{id:"g3",name:"Spülmaschine",typ:"spuel",on:false,dur:8100,n:12,by:7,from:null}],
alarm:{targets:["notify.mobile_app_iphone"]},alog:[],datacheck:[["src","Quelle","Tibber"],["res","Auflösung","Stunden · 24 Werte heute"],["tm","Preise für morgen","kommen meist ab 13 Uhr"],["gap","Lücken","keine"],["hist","Preis-Historie","39 Tage seit 17.11."],["eb","Verbrauch je Stunde","Haus-Energiebuch seit 17.11."]].map(([k,t,v])=>({k,t,v,st:"ok"}))}};
window.__TF=el._tfD.d; el._tfCk={per:"m",ref:"2026-12",ts:Date.now()+1e10,d:{cmp_ct:32}}; el._mdState().on.dt=true; 
const H=el._hass; H.states={...H.states,'person.tobias':{entity_id:'person.tobias',state:'home',attributes:{friendly_name:'Tobias'}}}; H.services={...(H.services||{}),notify:{mobile_app_tobias_iphone:{},telegram:{}}};
}"""
APP = "() => { window.__bus = []; el._hass.auth = { external: { config: { canWriteTag: true }, fireMessage: (m) => window.__bus.push(m) } }; }"


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


@pytest.fixture
def seite(browser):
    offen = []

    def neu(groesse="imac"):
        ctx, pg, fehler = U.neue_seite(browser, groesse)
        offen.append((ctx, fehler))
        pg.evaluate("() => swMethodenSync()")
        pg.evaluate(MOCK)
        pg.evaluate("() => { el._stOpen = true; el._stA = 'md'; el._stS = ''; el._modal = null; el._render(); }")
        return pg
    yield neu
    for ctx, fehler in offen:
        assert not [f for f in fehler if "ERR_" not in str(f)], fehler
        ctx.close()


def act(pg, a, k="", **x):
    pg.evaluate("([a, d]) => el._act(a, { dataset: d })", [a, {"k": k, **x}])
    pg.wait_for_timeout(60)


def tipp(pg, sel):
    pg.evaluate("(s) => { const e = el.shadowRoot.querySelector(s); if (!e) throw new Error('fehlt: ' + s); e.click(); }", sel)
    pg.wait_for_timeout(80)


def waehle(pg, sel, wert):
    pg.evaluate("([s, v]) => { const e = el.shadowRoot.querySelector(s); if (!e) throw new Error('fehlt: ' + s); e.value = v; if (e.value !== v) throw new Error('keine Option ' + v); e.dispatchEvent(new Event('change', { bubbles: true })); }", [sel, wert])
    pg.wait_for_timeout(80)


def da(pg, sel):
    return pg.evaluate("(s) => el.shadowRoot.querySelectorAll(s).length", sel)


def text(pg, sel="#stpage"):
    return pg.evaluate("(s) => el.shadowRoot.querySelector(s).innerText", sel)


def ws(pg, typ):
    return pg.evaluate("(t) => window.__wx.filter((m) => m.type.endsWith(t))", typ)


def cfg(pg):
    return pg.evaluate("() => el._tf().cfg")


# ---------------------------------------------------------------- Stromtarif
def test_tarif_quelle_und_sensor(seite):
    pg = seite()
    act(pg, "tfxopen", "q")
    assert text(pg, "#stpage .dsrad.on b") == "Automatisch" and da(pg, "#stpage .stsave:not([hidden])") == 0, "ohne Änderung keine Leiste"
    assert "Tibber umstellen" in text(pg)
    waehle(pg, '#stpage [data-f="tfxsens"]', "sensor.epex_spot_data_market_price")
    assert cfg(pg)["sensor"] == "sensor.epex_spot_data_market_price" and cfg(pg)["src"] == "auto", "die Quelle bleibt, der Sensor ist nur der Ersatz"
    assert "Erkannt: Börsenpreis" in text(pg) and da(pg, "#stpage .stsave.on") == 1
    tipp(pg, '#stpage [data-act="tfxbo"][data-k="off"]')
    tipp(pg, '#stpage [data-act="tfxsrc"][data-k="sensor"]')
    assert (cfg(pg)["boerse"], cfg(pg)["src"]) == ("off", "sensor")
    tipp(pg, '#stpage [data-act="stdrno"]')
    assert (cfg(pg)["boerse"], cfg(pg)["src"], cfg(pg)["sensor"]) == ("auto", "auto", "")


def test_tarif_aufloesung_verwerfen_stellt_auch_das_band_zurueck(seite):
    pg = seite()
    pg.evaluate("() => { window.__TF.res = 900; window.__TF.series.forEach((x) => { x.d = 900; }); }")
    act(pg, "tfxopen", "q")
    tipp(pg, '#stpage [data-act="tfxres"][data-k="h"]')
    assert pg.evaluate("() => (el._tfView || el._tf().cfg.res)") == "h"
    tipp(pg, '#stpage [data-act="stdrno"]')
    assert pg.evaluate("() => (el._tfView || el._tf().cfg.res)") == "q"


def test_tarif_preis_geraete_meldungen(seite):
    pg = seite("iphone")
    act(pg, "tfxopen", "p")
    assert "bis 26,4 ct" in text(pg)
    tipp(pg, '#stpage [data-act="tfxstep"][data-k="down"][data-s="0.5"]')
    assert "bis 25,9 ct" in text(pg), "die Stufen zeigen den Entwurf"
    tipp(pg, '#stpage [data-act="tfxnne"]')
    waehle(pg, '#stpage [data-f="tfxh"][data-k="ht_to"]', "21")
    assert cfg(pg)["nne"]["on"] is True and cfg(pg)["nne"]["ht_to"] == 21
    tipp(pg, '#stpage [data-act="tfxtab"][data-k="g"]')
    waehle(pg, '#stpage [data-f="tfxby"][data-k="g1"]', "20")
    waehle(pg, '#stpage [data-f="tfxfrom"][data-k="g1"]', "8")
    tipp(pg, '#stpage [data-act="tfxdev"][data-k="g2"]')
    assert cfg(pg)["devs"]["g1"] == {"on": True, "by": 20, "from": 8} and cfg(pg)["devs"]["g2"]["on"] is False
    assert da(pg, '#stpage [data-f="tfxby"][data-k="g2"]') == 0
    tipp(pg, '#stpage [data-act="tfxtab"][data-k="m"]')
    tipp(pg, '#stpage [data-act="tfxal"][data-k="below"]')
    tipp(pg, '#stpage [data-act="tfxstep"][data-k="a_below"][data-s="1"]')
    tipp(pg, '#stpage [data-act="tfxlead"][data-k="30"]')
    tipp(pg, '#stpage [data-act="tfxns"][data-k="notify.mobile_app_tobias_iphone"]')
    a = cfg(pg)["alarm"]
    assert a["below"] == {"on": True, "ct": 21} and a["lead"] == 30 and a["to"] == ["notify.mobile_app_tobias_iphone"]
    assert "Tobias iPhone" in text(pg) and "quiet" not in a
    tipp(pg, '#stpage [data-act="tfxtest"]')
    assert not ws(pg, "tarif_test"), "erst speichern, dann testen"
    tipp(pg, '#stpage [data-act="stdrok"]')
    p = ws(pg, "settings_patch")[-1]
    assert p["modul"] == "dt" and set(p["patch"]) == {"down", "nne", "devs", "alarm"}


def test_tarif_einfach_blendet_experten_karten_aus(seite):
    pg = seite()
    act(pg, "stmode", "experte")
    act(pg, "tfxopen", "p")
    sicht = "() => [...el.shadowRoot.querySelectorAll('#stpage .dsk')].filter((e) => e.offsetParent).length"
    voll = pg.evaluate(sicht)
    act(pg, "stmode", "einfach")
    assert pg.evaluate(sicht) == voll - 2 and da(pg, "#stpage .stxpb") == 1
    act(pg, "stmode", "experte")


def test_tarif_alter_reiter_und_ruhezeit_fuehrt_zu_mitteilungen(seite):
    pg = seite()
    act(pg, "tgxopen")
    act(pg, "tfxopen", "w")
    assert text(pg, "#main .st3h h2") == "Stromtarif", "Überschrift wechselt mit"
    assert text(pg, "#stpage .tmbt1 .sel") == "Geräte"
    tipp(pg, '#stpage [data-act="tfxtab"][data-k="m"]')
    tipp(pg, '#stpage [data-act="tfxruhe"]')
    assert pg.evaluate("() => [el._modal, el._stOpen, el._stA]") == [None, True, "me"]


def test_tarif_tibber_umstellen_und_zurueck(seite):
    pg = seite()
    act(pg, "tfxopen", "q")
    tipp(pg, '#stpage [data-act="tfxtib"]')
    assert pg.evaluate("() => el._modal.type") == "igtb"
    act(pg, "close")
    assert pg.evaluate("() => el._modal.type") == "tfset"


# ---------------------------------------------------------------- Tags & Karten
def test_tags_als_seite_mit_zusammengefasstem_protokoll(seite):
    pg = seite("iphone")
    act(pg, "tgxopen")
    assert pg.evaluate("() => el._stEmb()") and "1 Tag angelernt" in text(pg)
    assert "6-mal" in text(pg) and text(pg).count("Geklappt") == 2
    tipp(pg, '#stpage [data-act="tgxlog"]')
    assert text(pg).count("Geklappt") == 8
    kasten = pg.evaluate("() => { const s = el.shadowRoot.querySelector('#stpage .tgr .sw').getBoundingClientRect(); return [s.right <= innerWidth, s.width]; }")
    assert kasten[0] and kasten[1] > 30, "Schalter ganz zu sehen"


def test_tags_bearbeiten_aendert_erst_beim_speichern(seite):
    """Bis n29 stand nach „Zurück“ der neue Raum in der Liste, und der nächste Schalter speicherte ihn mit."""
    pg = seite()
    act(pg, "tgxopen")
    act(pg, "tgxedit", "04A2")
    assert da(pg, "#stpage .stsave") == 0 or da(pg, "#stpage .stsave.on") == 0
    waehle(pg, '#stpage [data-f="tgxs"][data-k="room"]', "r2")
    assert pg.evaluate("() => el._tgxD.cfg.tags['04A2'].act.arg") == "d1|r1"
    act(pg, "tgxback")
    act(pg, "close")
    assert pg.evaluate("() => el._modal.type") == "tgxedit", "nicht still verwerfen"
    tipp(pg, '#stpage [data-act="tgxtest"]')
    t = [m for m in ws(pg, "tg_act") if m["act"] == "test"][-1]
    assert t["preset"]["act"] == {"k": "lf_here", "arg": "d1|r2"}, "Testen nimmt, was auf der Seite steht"
    tipp(pg, '#stpage [data-act="tgxno"]')
    assert pg.evaluate("() => [el._modal.type, el._tgxD.cfg.tags['04A2'].act.arg]") == ["tgxmgr", "d1|r1"]
    act(pg, "tgxedit", "04A2")
    waehle(pg, '#stpage [data-f="tgxs"][data-k="room"]', "r2")
    tipp(pg, '#stpage [data-act="tgxzeit"]')
    tipp(pg, '#stpage [data-act="tgxwer"]')
    tipp(pg, '#stpage [data-act="tgxwho"][data-k="person.tobias"]')
    tipp(pg, '#stpage [data-act="tgxsave"]')
    n = ws(pg, "tg_set")[-1]["cfg"]["tags"]["04A2"]
    assert n["act"]["arg"] == "d1|r2" and (n["from"], n["to"], n["persons"]) == ("07:00", "22:00", ["person.tobias"])


def test_tags_name_eintippen_und_gleich_speichern(seite):
    pg = seite()
    act(pg, "tgxopen")
    act(pg, "tgxedit", "04A2")
    pg.evaluate("() => { const e = el.shadowRoot.querySelector('#stpage [data-f=tgxname]'); e.value = 'Fitness'; e.dispatchEvent(new Event('change', { bubbles: true })); }")
    pg.wait_for_timeout(450)
    tipp(pg, '#stpage [data-act="tgxsave"]')
    assert ws(pg, "tg_set")[-1]["cfg"]["tags"]["04A2"]["name"] == "Fitness"


def test_sticker_beschreiben_nur_in_der_app(seite):
    pg = seite("iphone")
    act(pg, "tgxopen")
    act(pg, "tgxneu")
    assert da(pg, '#stpage [data-act="tgxsticker"]') == 0 and "Home-Assistant-App" in text(pg)
    pg.evaluate(APP)
    act(pg, "tgxback")
    act(pg, "tgxneu")
    tipp(pg, '#stpage [data-act="tgxsticker"]')
    assert pg.evaluate("() => el.shadowRoot.querySelector('#stpage [data-act=tgxwrite]').disabled")
    tipp(pg, '#stpage [data-act="tgxa"][data-k="lf_here"]')
    tipp(pg, '#stpage [data-act="tgxwrite"]')
    assert not pg.evaluate("() => window.__bus.length"), "ohne Raum noch nicht"
    waehle(pg, '#stpage [data-f="tgxs"][data-k="room"]', "r1")
    tipp(pg, '#stpage [data-act="tgxwrite"]')
    pg.wait_for_timeout(100)
    assert pg.evaluate("() => window.__bus") == [{"type": "tag/write", "payload": {"tag": "neu-1", "name": "Luftentfeuchter steht in Sportzimmer"}}]
    assert "Wartet auf den ersten Scan" in text(pg)
    tipp(pg, '#stpage [data-act="tgxagain"][data-k="neu-1"]')
    assert pg.evaluate("() => window.__bus.length") == 2


def test_tag_aus_home_assistant_uebernehmen(seite):
    pg = seite()
    act(pg, "tgxopen")
    act(pg, "tgxneu")
    assert "1 Tag ist dort schon bekannt" in text(pg)
    tipp(pg, '#stpage [data-act="tgxha"]')
    assert "Haustür" in text(pg) and "04A2" not in text(pg)
    tipp(pg, '#stpage [data-act="tgxnew"]')
    assert pg.evaluate("() => [el._modal.draft.id, el._modal.draft.name, el._modal.draft.isNew]") == ["aa-1", "Haustür", True]
    tipp(pg, '#stpage [data-act="tgxalle"]')
    waehle(pg, '#stpage [data-f="tgxs"][data-k="g"]', "fh")
    waehle(pg, '#stpage [data-f="tgxs"][data-k="a"]', "pres_vac")
    tipp(pg, '#stpage [data-act="tgxdays"][data-s="1"]')
    tipp(pg, '#stpage [data-act="tgxsave"]')
    assert ws(pg, "tg_set")[-1]["cfg"]["tags"]["aa-1"]["act"] == {"k": "pres_vac", "arg": 8}


def test_anlernen_endet_beim_verlassen_und_meldet_nichts_erkannt(seite):
    """Bis n29 lief das Anlernen bis zu 30 Sekunden weiter, und ein Scan in dieser Zeit tat nichts."""
    pg = seite()
    act(pg, "tgxopen")
    act(pg, "tgxlearn")
    assert "Jetzt an einen Leser halten" in text(pg)
    pg.evaluate("() => { window.__TG = { ...window.__TG, learn: { active: false, left: 0, found: null } }; }")
    pg.wait_for_timeout(1900)
    assert "Nichts erkannt" in text(pg)
    act(pg, "tgxlearn")
    pg.evaluate("() => { window.__wx = []; }")
    act(pg, "close")
    pg.wait_for_timeout(1900)
    assert [m["act"] for m in ws(pg, "tg_act")] == ["stop"]


def test_unbekannter_tag_fehlendes_geraet_und_loeschen(seite):
    pg = seite()
    act(pg, "tgxopen")
    tipp(pg, '#stpage [data-act="tgxnew"]')
    assert pg.evaluate("() => el._modal.draft.id").startswith("82b325e0")
    act(pg, "tgxno")
    pg.evaluate("() => { el._lf = () => ({ cfg: { devs: [] }, rooms: [] }); el._lfDev = () => null; el._renderModal(); }")
    assert "Diesen Entfeuchter gibt es nicht mehr." in text(pg)
    act(pg, "tgxedit", "04A2")
    tipp(pg, '#stpage [data-act="tgxdel"]')
    assert not ws(pg, "tg_set"), "erst nachfragen"
    tipp(pg, '#stpage [data-act="tgxdelja"]')
    assert "04A2" not in ws(pg, "tg_set")[-1]["cfg"]["tags"]


def test_rueckmeldung_auf_der_seite(seite):
    pg = seite()
    act(pg, "tgxopen")
    tipp(pg, '#stpage [data-act="tgxfb"]')
    tipp(pg, '#stpage [data-act="tgxfbn"][data-k="notify.mobile_app_tobias_iphone"]')
    assert ws(pg, "tg_set")[-1]["cfg"]["fb"]["notify"] == ["notify.mobile_app_tobias_iphone"]
    act(pg, "tgxedit", "04A2")
    tipp(pg, '#stpage [data-act="tgxfbt"][data-k="notify"]')
    assert pg.evaluate("() => el._modal.draft.fb.notify") is True
