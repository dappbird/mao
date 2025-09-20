import { Api } from "../../api/Api";
import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { SortUtils } from "../../api/math/SortUtils";
import { Button } from "../../api/nodes/button/Button";
import { Label } from "../../api/nodes/label/Label";
import { MyNode } from "../../api/nodes/MyNode";
import { Spine, SPINE_MAX_UN_USE_IMAGE_SIZE } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { HashMap } from "../../api/struct/HashMap";
import { ITimer } from "../../api/timer/ITimer";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { E_Consts } from "../../consts/Consts";
import { E_GameMainPage } from "../../data/defines/E_GameMainPage";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { E_RandomEventType } from "../../data/defs/random_event/E_RandomEventType";
import { E_ActorType } from "../../data/defs/server_fight/E_ActorType";
import { E_Camp } from "../../data/defs/server_fight/E_Camp";
import { E_SkillType } from "../../data/defs/server_fight/E_SkillType";
import { CDItem } from "../../data/excel/CDItem";
import { CDMonster } from "../../data/excel/CDMonster";
import { CDPet } from "../../data/excel/CDPet";
import { CDRandomEvent } from "../../data/excel/CDRandomEvent";
import { CDSkill } from "../../data/excel/CDSkill";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { CDStage } from "../../data/excel/CDStage";
import { CDUnit } from "../../data/excel/CDUnit";
import { CEStage } from "../../data/excel_extend/CEStage";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { SDRandomEvent } from "../../data/server/SDRandomEvent";
import { SDServer } from "../../data/server/SDServer";
import { BattleFightParam } from "../../data/struct/BattleFightParam";
import { ClientBattleEffectIcon } from "../../data/struct/ClientBattleEffectIcon";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { SuspendTip } from "../com/SuspendTip";
import { WndGameMain } from "../hall/WndGameMain";
import { WndDescUtils } from "../utils/WndDescUtils";
import { WndIconUtils } from "../utils/WndIconUtils";
import { BattleLogicNode } from "./BattleLogicNode";
import { BattleMap } from "./BattleMap";
import { BattleStageInfoLayer } from "./BattleStageInfoLayer";
import { ClientActor, E_ClientActorAttr } from "./data/ClientActor";
import { ClientBattleData, E_ClientBattleDataAttr } from "./data/ClientBattleData";
import { E_BRE_EffectTarget } from "./defs/E_BRE_EffectTarget";
import { E_BRE_TextTarget } from "./defs/E_BRE_TextTarget";
import { E_BRE_TextType } from "./defs/E_BRE_TextType";
import { E_BattleStatus } from "./E_BattleStatus";
import { BattleCommon } from "./types/BattleCommon";



/**血量宽度 */
const HP_MANA_BAR_MAX_WIDTH = 114;
/**变化时间 */
const BAR_TWEEN_UPDATE_TIME = 0.2;
/**宠物位置偏移 */
const PET_OFFSET_X = 98;
/**偏移缓存 */
const INFO_OFFSET_TMP = cc.v2();


/**
 * 显示层级
 */
const enum E_BattleZIndex {
    /**骨骼动画 */
    ActorModel = 10,
    /**护盾 */
    SkillEffect = 30,
    /**血量 */
    ActorInfo,
    /**血蓝变化 */
    HpMana,
    /**连击闪避暴击格挡等 */
    CritDodgeEtc,
    /**技能名 */
    SkillName,

}


/**
 * 战斗地图-显示层
 */
export class BattleLayer extends MyNode {

    /**资源载入完毕事件名 */
    public static readonly BATTLE_MAP_LOADED_EVENT_NAME = 'BattleLayer_BATTLE_RES_LOADED';
    /**spine使用统计缓存 */
    private static spineUseSizeMap = new HashMap<string, boolean>();

    /**地图 */
    public battleMap: BattleMap = null;
    /**演员层 */
    public actorLayer: cc.Node = null;
    /**提示层（如boss来袭） */
    public topTipLayer: cc.Node = null;


    /**释放标志 */
    protected _destroyed = false;
    /**战斗数据 */
    protected battleData: ClientBattleData = null;
    /**关联的战斗逻辑 */
    protected battleLogic: BattleLogicNode = null;

    /**角色血条信息-空闲 */
    protected actorInfoList: cc.Node[] = [];
    /**角色spine-空闲 */
    protected unUseSpineList: Spine[] = [];
    /**清资源时间 */
    protected lastClearUnUseSpineResTime = 0;

    /**角色信息 */
    protected actorInfoMap = new HashMap<number, cc.Node>();
    /**角色显示 */
    protected actorSpineMap = new HashMap<number, Spine>();
    /**特效显示*/
    protected skillEffectSpineMap = new HashMap<number, Spine>();
    /**特效是否有效*/
    protected skillEffectActiveMap = new HashMap<number, boolean>();

    /**随机事件特效显示 */
    protected randomEventSpineMap = new HashMap<number, Spine[]>();
    /**buff图标 (camp [eventId, icon])*/
    public buffIconMap = new HashMap<number, ClientBattleEffectIcon>();

    /**
     * 构造函数
     */
    public constructor(battleLogic: BattleLogicNode) {
        super();

        this.battleLogic = battleLogic;
        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);
        this.resetBattleMap();

        //zorder = 9
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleDataUpdated), this, this.lastUpdate);
        this.initBattle();
        this.initListener();

        //战斗信息
        const stageInfo = new BattleStageInfoLayer(battleLogic);
        stageInfo.zIndex = BattleCommon.UI_ZINDEX;
        this.addChild(stageInfo);
    }


    /**释放 */
    public destroy(): boolean {

        if (this._destroyed) {
            return false;
        }
        this._destroyed = true;

        if (this.buffIconMap) {
            this.clearBuffIcon();
            this.buffIconMap.clear();
            this.buffIconMap = null;
        }

        if (this.battleMap) {
            this.battleMap.destroy();
            this.battleMap = null;
        }

        return super.destroy();
    }


    /**已释放 */
    public get destroyed() {
        return this._destroyed;
    }


    /**
     * 清空buff图标
     */
    public clearBuffIcon(): void {
        const list = this.buffIconMap.getValues();
        for (let i = list.length - 1; i >= 0; i--) {
            list[i].destroy();
        }
        this.buffIconMap.clear();
    }


    /**
     * 重置地表
     */
    public resetBattleMap(): void {

        const stateId = this.getBattleStageByType();
        const stageConfig = CDStage.getData(stateId);
        //const randomData = SDRandomEvent.getEventListByType(MyServer.sdPlayer, E_RandomEventType.Stage);

        //爬塔战斗背景特俗处理
        let url = this.battleLogic.reportType == E_BattleReportType.TrialTower ? 'scene_6' : stageConfig.scene.trim();
        /**怪物之门特殊处理 */
        // if (randomData.length > 0) {
        //     let guaiwuzhimenID = 31;
        //     for (let i = 0; i < randomData.length; ++i) {
        //         if (randomData[i].configId === guaiwuzhimenID) {
        //             url = 'scene_7';
        //         }
        //     }
        // }
        const sceneName = url.length > 2 ? url : 'scene_1'; //'scene_' + (1 + BattleLayer.count++ % 5);//TODO 

        if (this.battleMap
            && sceneName === this.battleMap.getPlistUrl()) {
            return;
        }

        const oldMap = this.battleMap;

        this.battleMap = new BattleMap(this, sceneName, () => {
            if (oldMap) {
                const time = 618 / 1000;
                oldMap.toHide(time);
                this.battleMap.toShow(time);
            }
            else {
                this.actorLayer.active = true;
                this.actorLayer.y = this.battleMap.actorBgMiddle;
                this.topTipLayer.y = this.actorLayer.y + 128;
                IAsync.dispatch(BattleLayer.BATTLE_MAP_LOADED_EVENT_NAME, this.battleLogic);
            }
        });
    }


    /**
     *  根据战斗类型获取关卡
     */
    private getBattleStageByType(): number {
        const type = this.battleLogic.reportType;
        let stageId = 0;

        if (type == E_BattleReportType.TrialTower) {
            stageId = MyServer.sdPlayer.trialTower.stageId;
        }
        else if (type == E_BattleReportType.RandomEvent) {
            stageId = MyServer.sdPlayer.randomEvent.stageInfo.stageId;
        }
        else if (type == E_BattleReportType.WorldBoss) {
            const idx = SDServer.getPassWeekDay(MyServer.sdPlayer);
            stageId = CEStage.worldBossStage.getKeys()[idx];
        }
        else {
            stageId = MyServer.sdPlayer.battleStage.battleStageId;
        }

        return stageId;
    }


    /**
     * 战斗人物
     */
    protected initBattle(): void {

        //提示层
        {
            const layer = this.topTipLayer = new cc.Node();
            layer.x = 0;
            layer.zIndex = 98;
            this.addChild(layer, 98);
        }


        //演员层
        {
            const layer = this.actorLayer = new cc.Node();
            layer.x = 0;
            layer.active = false;
            layer.zIndex = 9;
            this.addChild(layer, 9);
        }

        //战斗开始时的移动
        let moveTimeCount = 0;
        const moveLoop = () => {
            this.updateEnemyPos(this.battleLogic.rightActorPosX);
            if (this.battleLogic.status === E_BattleStatus.MoveToFight) {
                moveTimeCount += ITimer.getDt();
                this.battleMap.setMoveTime(moveTimeCount);
            }
            else {
                ITimer.clear(this, moveLoop);
            }
        };

        //资源载入完毕，进入下一战斗
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleResLoadComplete), this, (logic: BattleLogicNode, bd: ClientBattleData) => {
            if (logic !== this.battleLogic) {
                return;
            }

            this.battleData = bd;

            this.recoverActorRes();
            this.loadActorRes(bd);
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleDataUpdated), bd);

            const actorList = this.battleData.actorMap.getValues();

            for (let i = 0; i < actorList.length; i++) {
                const actor = actorList[i];
                const actorID = actor.attrs[E_ClientActorAttr.ActorId];
                {
                    const curv = actor.attrs[E_ClientActorAttr.Hp];
                    const maxcv = actor.attrs[E_ClientActorAttr.HpMax];
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActorHpUpdate), actorID, curv, maxcv);
                }
                {
                    const curv = actor.attrs[E_ClientActorAttr.Mana];
                    const maxcv = actor.attrs[E_ClientActorAttr.ManaMax];
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActorManaUpdate), actorID, curv, maxcv);
                }
            }

            //开始靠近
            ITimer.frameLoop(1, this, moveLoop);
        });
    }


    /**
     * 回收资源
     */
    protected recoverActorRes(): void {

        //info
        {
            const list = this.actorInfoList;
            const map = this.actorInfoMap;
            const vs = map.getValues();
            for (let i = vs.length - 1; i >= 0; i--) {
                vs[i].active = false;
                list.push(vs[i]);
            }
            map.clear();
        }

        //actor spine
        {
            const vs = this.actorSpineMap.getValues();
            for (let i = vs.length - 1; i >= 0; i--) {
                Api.offAll(vs[i]);
                this.setSpineUnUse(vs[i]);
            }
            this.actorSpineMap.clear();
        }

        //shield
        {
            const vs = this.skillEffectSpineMap.getValues();
            for (let i = vs.length - 1; i >= 0; i--) {
                this.setSpineUnUse(vs[i]);
            }
            this.skillEffectSpineMap.clear();
        }

        this.skillEffectActiveMap.clear();
    }


    /**
     * 载入资源
     * @param bd 
     */
    protected loadActorRes(bd: ClientBattleData): void {
        const list = bd.actorMap.getValues();
        for (let i = 0; i < list.length; i++) {
            const actor = list[i];
            this.loadSpine(actor);
            this.loadActorInfo(actor);
            this.loadBattleBuffInfo(actor);
        }
    }

    /**
     * 载入spine
     * @param actor 
     * @returns 
     */
    protected loadSpine(actor: ClientActor): void {

        const url = actor.reportRole.actor.model;
        if (!url) {
            console.error('not config actor spine url, config id = ' + actor.reportRole.actor.configId);
        }

        let selSpine: Spine = null;

        //回收
        {
            const fullUrl = Spine.getSpineFullUrl(url);
            const list = this.unUseSpineList;
            for (let i = list.length - 1; i >= 0; i--) {
                const sp = list[i];
                if (sp.url === fullUrl) {
                    list.splice(i, 1);
                    selSpine = sp;
                    break;
                }
            }
        }


        if (!selSpine) {
            const sp = selSpine = Spine.createSync(url);
            if (sp) {
                const rp = actor.reportRole.actor;
                let zIndex = E_BattleZIndex.ActorModel;
                if (rp.actorType === E_ActorType.Pet) {
                    zIndex += (rp.petPos - 1) % 2 === 0 ? -1 : 1;
                }
                sp.zIndex = zIndex;
                this.actorLayer.addChild(sp);
            }
        }

        if (!selSpine) {
            console.error('can not load actor spine url = ' + url);
            return;
        }

        const inLeft = actor.attrs[E_ClientActorAttr.Camp] === E_Camp.Left;
        const actorId = actor.attrs[E_ClientActorAttr.ActorId];

        this.actorSpineMap.put(actorId, selSpine);

        Api.offAll(selSpine);
        selSpine.active = true;
        selSpine.opacity = 255;
        selSpine.scaleX = inLeft ? 1 : -1;
        selSpine.scaleY = 1;
        selSpine.play(inLeft ? 'run' : 'idle', true, 1, true);
        selSpine.x = this.getActorPosX(actorId);
        selSpine.y = this.getActorPosY(actorId);

        //3只宠物的话，居中就好
        const reportActor = actor.reportRole.actor;
        if (reportActor.actorType === E_ActorType.Pet) {
            selSpine.zIndex += 1 - ((reportActor.petPos - 1) % 2);
        }
    }

    /**初始化战斗BUFF信息
    * 
    */
    protected loadBattleBuffInfo(actor: ClientActor) {
        const res = Loader.getRes('prefabs/main/battle_actorBuff_info', cc.Prefab) as cc.Prefab;
        const reportActor = actor.reportRole.actor;
        const list = this.actorInfoList;
        if (!list || list.length <= 0) {
            if (res && (reportActor.actorType === E_ActorType.Player)) {
                let node = NodeUtils.instantiate(res);
                node.zIndex = E_BattleZIndex.ActorInfo;
                this.actorLayer.addChild(node);
                const actorId = actor.getv(E_ClientActorAttr.ActorId);
                //坐标
                const offset = cc.v2(-30, -50);
                node.x = this.getActorPosX(actorId) + offset.x;
                node.y = this.getActorPosY(actorId) + offset.y;
                this.initBattleBuff(node.getChildByName('buf_icons'), this.battleLogic, actorId);
            }

        }
    }
    /**
    * 初始化战斗buff显示
    * @param node 
    * @param logic 
    */
    private initBattleBuff(
        node: cc.Node,
        logic: BattleLogicNode,
        actorId: number
    ): void {

        const prefab = NodeUtils.getChildByName(node, 'icon');
        prefab.active = false;

        const iconList: cc.Node[] = [];
        const effectShowList: ClientBattleEffectIcon[] = [];

        //帧更新
        ITimer.frameLoop(1, node, () => {
            node.active = false;
            if (!logic.curBattle) {
                return;
            }

            if (WndGameMain.curOpenPageIndex !== E_GameMainPage.Battle) {
                if (logic.reportType === E_BattleReportType.MainStage
                    || logic.reportType === E_BattleReportType.RandomEvent) {
                    return;
                }
            }
            //显示对象
            effectShowList.length = 0;
            //  const actorId = logic.curBattle.getCampPlayerActorId(E_Camp.Left);
            if (actorId) {
                const vs = logic.battleLayer.buffIconMap.getValues();
                for (let i = vs.length - 1; i >= 0; i--) {
                    const effect = vs[i];
                    const pt = logic.curBattle.attrs[E_ClientBattleDataAttr.PlayTime];
                    let remainShowTime = (effect.endTime - effect.createTime) - (pt - effect.createTime);
                    let configId = effect.configId;
                    let buffType = CDSkillEffect.getData(configId).place;
                    let isShowBuff = buffType === 0 || buffType === 1;
                    if (isShowBuff && effect.activeTime > 0 && remainShowTime > 0 && effect.actorId == actorId) {
                        effectShowList.push(effect);
                    }
                }
            }

            if (0 === effectShowList.length) {
                return;
            }

            //按时间排序
            let count = 0;
            node.active = true;
            SortUtils.quickSort(effectShowList, this.cmpEffect);

            for (let i = 0, len = effectShowList.length; i < len; i++) {

                const effect = effectShowList[i];

                let icon = iconList[count];
                if (!icon) {
                    icon = iconList[count] = NodeUtils.instantiate(prefab);
                    prefab.parent.addChild(icon);
                    //按了需要弹出详情
                    {
                        Button.addDefaultListener(icon, () => {
                            let configId = effect.configId;
                            const desc = WndDescUtils.getSkillEffectDesc(configId);
                            if (desc) {
                                //TODO
                                SuspendTip.add(desc);
                            }

                        });
                    }
                }


                icon.active = true;
                Loader.loadDynamicSprite(icon, 'com_res/battle_buff/' + effect.icon);
                //buff持续时间进度条
                {
                    let maskNode = NodeUtils.getChildByName(icon, 'mask');
                    maskNode.active = true;
                    let maskSprite = maskNode.getComponent(cc.Sprite);
                    let updateTime = () => {
                        if (effect.endTime > 0) {
                            /**运行时间 */
                            const pt = logic.curBattle.attrs[E_ClientBattleDataAttr.PlayTime];
                            /**百分比(当前持续 = 运行时间- 产生时间) /  (总持续时间  = 结束时间-产生时间)*/
                            let parent = (1 - ((pt - effect.createTime) / (effect.endTime - effect.createTime)));
                            if (parent <= 0 && maskNode.active) {
                                maskSprite.fillRange = 0;
                                ITimer.clearAll(maskNode);
                            } else {
                                maskSprite.fillRange = parent;
                            }
                        }
                    }

                    ITimer.frameLoop(1, maskNode, updateTime);
                }
                count++;
            }

            //隐藏
            for (let i = count, len = iconList.length; i < len; i++) {
                iconList[i].active = false;
            }
        });
    }

    /**
     * 比较技能效果
     * @param v1 
     * @param v2 
     * @returns 
     */
    private cmpEffect(v1: ClientBattleEffectIcon, v2: ClientBattleEffectIcon): number {
        if (v1.activeTime !== v2.activeTime) {
            return v1.activeTime - v2.activeTime;
        }
        return v1.effectId - v2.effectId;
    }

    /**
     * 初始化角色血条信息
     * @param actor 
     * @returns 
     */
    protected loadActorInfo(actor: ClientActor): void {
        const list = this.actorInfoList;
        let info = list.pop();
        if (!info) {
            const res = Loader.getRes('prefabs/main/battle_actor_info', cc.Prefab) as cc.Prefab;
            if (res) {
                info = NodeUtils.instantiate(res);
                info.zIndex = E_BattleZIndex.ActorInfo;
                this.actorLayer.addChild(info);
            }
        }

        if (!info) {
            return;
        }

        const actorId = actor.getv(E_ClientActorAttr.ActorId);
        info.active = true;
        info.opacity = 255;
        Api.offAll(info);
        this.actorInfoMap.put(actorId, info);

        const reportActor = actor.reportRole.actor;
        const actorName = NodeUtils.getChildByName(info, 'actor_name');
        const nameL = actorName.getComponent(cc.Label);

        if (reportActor.actorType === E_ActorType.Player) {
            nameL.string = reportActor.nickname as string;
        }
        else if (reportActor.actorType === E_ActorType.Monster) {
            const monsterConfig = CDMonster.getData(reportActor.configId);
            const unitConfig = CDUnit.getData(monsterConfig.unitID);
            let namev = '';

            //等级
            if (reportActor.level) {
                namev += (namev.length > 0 ? ' ' : '') + 'Lv.' + reportActor.level;
            }
            else if (monsterConfig) {
                namev += (namev.length > 0 ? ' ' : '') + 'Lv.' + monsterConfig.level;
            }
            //名称
            if (reportActor.nickname && reportActor.nickname.length > 0) {
                namev += (namev.length > 0 ? ' ' : '') + reportActor.nickname;
            }
            else if (reportActor.configNickname) {
                namev += (namev.length > 0 ? ' ' : '') + LanguageUtils.getV(reportActor.configNickname as number);
            }
            else if (unitConfig) {
                namev += (namev.length > 0 ? ' ' : '') + LanguageUtils.getV(unitConfig.name);
            }
            nameL.string = namev;
        }
        else if (reportActor.actorType === E_ActorType.Pet) {
            const petConfig = CDPet.getData(reportActor.configId);
            let namev = '';
            if (reportActor.level) {
                namev += (namev.length > 0 ? ' ' : '') + 'Lv.' + reportActor.level;
            }
            if (reportActor.nickname && reportActor.nickname.length > 0) {
                namev += (namev.length > 0 ? ' ' : '') + reportActor.nickname;
            }
            else if (reportActor.configNickname) {
                namev += (namev.length > 0 ? ' ' : '') + LanguageUtils.getV(reportActor.configNickname as number);
            }
            else if (petConfig) {
                namev += (namev.length > 0 ? ' ' : '') + LanguageUtils.getV(petConfig.name);
            }
            nameL.string = namev;
        }
        else {
            nameL.string = 'unknown';
        }

        //坐标
        const offset = this.getShowInfoOffset(actorId);
        info.x = this.getActorPosX(actorId) + offset.x;
        info.y = this.getActorPosY(actorId) + offset.y;

        //血条 + 蓝条 +名称显示控制
        {
            const hp = NodeUtils.getChildByName(info, 'bg_hp');
            const mp = NodeUtils.getChildByName(info, 'bg_mana');
            if (reportActor.actorType === E_ActorType.Pet) {
                hp.active = mp.active = actorName.active = false;
            }
            else {
                hp.active = mp.active = actorName.active = true;
            }
            if (reportActor.actorType === E_ActorType.Monster || reportActor.actorType === E_ActorType.Player) {
                mp.active = false;
            }
            /** 世界BOOS不显示血条*/
            const type = this.battleLogic.reportType;
            if (type == E_BattleReportType.WorldBoss && reportActor.actorType === E_ActorType.Monster) {
                hp.active = false;
            }
        }
    }


    /**
     * 怪物位置
     * @param x 
     */
    protected updateEnemyPos(x: number): void {

        const ks = this.actorSpineMap.getKeys();
        const list = this.actorSpineMap.getValues();

        for (let i = list.length - 1; i >= 0; i--) {
            const actor = this.battleData.actorMap.get((ks[i]));
            if (actor.attrs[E_ClientActorAttr.Camp] === E_Camp.Right) {
                list[i].x = x;
                if (actor.attrs[E_ClientActorAttr.ActorType] === E_ActorType.Pet) {
                    list[i].x += this.getPetDx(actor.attrs[E_ClientActorAttr.PetPos]);
                }
            }
            const info = this.actorInfoMap.get(ks[i]);
            if (info) {
                info.x = list[i].x;
            }
        }

        if (this.battleLogic.status !== E_BattleStatus.MoveToFight) {
            for (let i = list.length - 1; i >= 0; i--) {
                list[i].play('idle');
            }
        }
    }


    /**
     * 最后更新
     */
    private lastUpdate(bd: ClientBattleData): void {
        if (bd !== this.battleData) {
            return;
        }

        //info
        {
            const list = this.actorInfoList;
            const map = this.actorInfoMap;
            const ks = map.getKeys();

            for (let i = ks.length - 1; i >= 0; i--) {
                const actor = this.battleData.actorMap.get(ks[i]);
                if (!actor || actor.destroyed) {
                    const info = map.remove(ks[i]);
                    info.active = false;
                    list.push(info);
                    continue;
                }
            }
        }
    }


    /**
    * 宠物位置偏移x
    * @param petPos 
    */
    protected getPetDx(petPos: number): number {
        const pos = petPos - 1;
        const x = PET_OFFSET_X * (Math.floor(pos / 2) + 1);
        return x;
    }


    /**
     * 位置x
     * @param id 
     */
    protected getActorPosX(id: number): number {
        if (this.battleData) {
            const actor = this.battleData.actorMap.get(id);
            if (actor) {
                const rp = actor.reportRole.actor;
                const inLeft = actor.attrs[E_ClientActorAttr.Camp] === E_Camp.Left;

                if (!inLeft && this.battleLogic.status < E_BattleStatus.Fighting) {
                    let x = this.battleLogic.rightActorPosX || -99999;
                    if (rp.actorType === E_ActorType.Pet) {
                        x += this.getPetDx(rp.petPos);
                    }
                    return x;
                }

                let x = BattleLogicNode.ACTOR_DISTANCE;
                if (rp.actorType === E_ActorType.Pet) {
                    x += this.getPetDx(rp.petPos);
                }

                return inLeft ? -x : x;
            }
        }
        return -99999;
    }


    /**
     * 位置y
     * @param id 
     */
    protected getActorPosY(id: number): number {
        if (this.battleData) {
            const actor = this.battleData.actorMap.get(id);
            if (actor) {
                const rp = actor.reportRole.actor;
                let y = 0;
                if (rp.actorType === E_ActorType.Pet) {
                    let inMiddle = false;
                    if (rp.petPos === 3) {
                        const rp = this.battleLogic.curBattle.db.report;
                        const brc = rp.getCamp(actor.attrs[E_ClientActorAttr.Camp]);
                        if (brc.getRoleKeys().length === 4) {
                            inMiddle = true;
                        }
                    }
                    if (!inMiddle) {
                        const dy = 50;
                        const pos = rp.petPos - 1;
                        y += (pos % 2 === 0) ? -dy : dy;
                    }
                }
                return y;
            }
        }
        return 0;
    }


    /**
   * 获取形象高度
   * @param id 
   */
    protected getSpineWidth(id: number): number {
        const spine = this.actorSpineMap.get(id);
        if (spine) {
            return 200;
        }
        return 180;
    }


    /**
     * 获取偏移位置
     * @param out 
     */
    protected getShowInfoOffset(
        id: number,
        out: cc.Vec2 = INFO_OFFSET_TMP
    ): cc.Vec2 {

        const actor = this.battleLogic.curBattle.actorMap.get(id);
        let setted = false;

        if (actor && actor.attrs[E_ClientActorAttr.ActorType] === E_ActorType.Monster) {
            const monsterConfig = CDMonster.getData(actor.reportRole.actor.configId);
            if (monsterConfig && monsterConfig.unitID) {
                const unitConfig = CDUnit.getData(monsterConfig.unitID);
                if (unitConfig && unitConfig.hpPlace.length === 2) {
                    setted = true;
                    out.x = unitConfig.hpPlace[0];
                    out.y = unitConfig.hpPlace[1];
                }
            }
        }

        if (!setted) {
            out.x = 0;
            out.y = this.getSpineHeight(id);
        }

        //镜像
        if (actor
            && 0 !== out.x
            && actor.attrs[E_ClientActorAttr.Camp] === E_Camp.Left) {
            out.x = - out.x;
        }

        return out;
    }


    /**
    * 获取形象高度
    * @param actorId 
    */
    protected getSpineHeight(actorId: number): number {
        const spine = this.actorSpineMap.get(actorId);
        if (spine) {
            return Math.max(139, spine.height);
        }
        return 139;
    }


    /**
     * 初始化监听
     */
    protected initListener(): void {

        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleActorHpUpdate), this, this.updateHp);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleActorManaUpdate), this, this.updateMana);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleActorDead), this, this.listenActorDead);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleActorReleaseSkill), this, this.listenBattleActorReleaseSkill);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleAddSkillEffect), this, this.listenAddSkillEffect);

        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleDestroySkillEffect), this, this.listenDestroySkillEffect);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleActiveSkillEffect), this, this.listenActiveSkillEffect);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleUpdateSkillEffectEndTime), this, this.listenUpdateSkillEffectEndTime);

        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleDribble), this, this.listenDribble);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleDodge), this, this.listenDodge);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleBlock), this, this.listenBlock);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleCrit), this, this.listenCrit);

        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleRandomEventActive), this, this.listenRandomEventActive);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleRandomEventNative), this, this.listenRandomEventNative);

        //
        IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, this.verifyComplete);
        IAsync.on(BattleLogicNode.BATTLE_REPORT_LOADED_EVENT_NAME, this, this.battleReportLoadSuccess);
    }


    /**
     * 是否为己方更新
     * @returns 
     */
    private isMyselfBattle(): boolean {
        const isMySelf = BattleLogicNode.running === this.battleLogic;
        if (!BattleLogicNode.running) {
            console.error('BattleLogicNode.running === null');
        }
        return isMySelf;
    }


    /**是否为主线玩家 */
    private isMainStagePlayer(id: number): boolean {
        const actor = MyServer.battleMainStageActor;
        if (actor
            && actor === this.battleLogic.mainStageActor
            && id === actor.getv(E_ClientActorAttr.ActorId)) {
            return true;
        }
        return false;
    }


    /**
     * 战报载入结果
     * @param logic 
     * @param success 
     * @returns 
     */
    protected battleReportLoadSuccess(logic: BattleLogicNode, success: boolean): void {
        //属于其他战斗
        if (logic !== this.battleLogic) {
            return;
        }
        if (!success) {
            return;
        }

        const info = logic.nextBattle.db.report.info;
        if (info.stageId === 0) {
            return;
        }

        const config = CDStage.getData(info.stageId);
        if (!config || config.boss !== info.monsterId) {
            return;
        }

        const img = new cc.Node();
        img.addComponent(cc.Sprite);
        Loader.loadDynamicSprite(img, 'com_res/battle_fight/boss_coming/battle_boss');
        this.addBigWordShowInSceneMiddle(img);
    }



    /**
     * 战斗验证完毕
     */
    protected verifyComplete(logic: BattleLogicNode): void {
        //属于其他战斗
        if (logic !== this.battleLogic) {
            return;
        }

        const oldRunning = BattleLogicNode.running;
        BattleLogicNode.running = logic;

        //事件特效失效
        {
            const actorIdList = logic.curBattle.actorMap.getKeys();
            const eventConfigIdList = this.randomEventSpineMap.getKeys();

            for (let j = eventConfigIdList.length - 1; j >= 0; j--) {
                for (let i = actorIdList.length - 1; i >= 0; i--) {
                    this.listenRandomEventNative(actorIdList[i], eventConfigIdList[j]);
                }
            }
        }


        BattleLogicNode.running = oldRunning;
    }


    /**
     * 随机事件生效
     * @param actorId 
     * @param randomConfigId 
     */
    protected listenRandomEventActive(
        actorId: number,
        randomConfigId: number
    ): void {

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const config = CDRandomEvent.getData(randomConfigId);
        if (!config) {
            return;
        }

        this.addRandomEventSpineEffect(actorId, config, randomConfigId);        //特效
        this.addRandomEventText(actorId, config);       //飘字

    }


    /**
     * 特效显示
     * @param actorId 
     * @param config 
     * @param randomConfigId 
     * @returns 
     */
    private addRandomEventSpineEffect(
        actorId: number,
        config: CDRandomEvent,
        randomConfigId: number
    ): void {

        const url = config.effect.trim();
        if (url.length === 0) {
            return;
        }

        const fullUrl = Spine.getSpineFullUrl(url + '/' + url);
        Spine.preload(fullUrl, this, (success: boolean) => {
            if (!success) {
                return;
            }

            const playEffectActorIdList = [];

            switch (config.target) {
                default:
                    console.error('unknown random event effect target type = ' + config.target);
                    break;

                case E_BRE_EffectTarget.Self:
                    playEffectActorIdList.push(actorId);
                    break;

                case E_BRE_EffectTarget.Enemy:
                    {
                        const dst = this.battleData.getEnemyActorId(actorId);
                        if (dst >= 0) {
                            playEffectActorIdList.push(dst);
                        }
                    }
                    break;

                case E_BRE_EffectTarget.SelfCamp:
                    {
                        this.battleData.getCampActorIdList(actorId, true, playEffectActorIdList);
                    }
                    break;
            }

            //创建
            if (playEffectActorIdList.length > 0) {
                const spList: Spine[] = [];
                for (let i = playEffectActorIdList.length - 1; i >= 0; i--) {
                    const sp = Spine.createSync(fullUrl);
                    if (!sp) {
                        continue;
                    }

                    sp.zIndex = E_BattleZIndex.SkillEffect;
                    this.actorLayer.addChild(sp);

                    const x = this.getActorPosX(actorId);
                    const y = this.getActorPosY(actorId);
                    sp.x = x;
                    sp.y = y;
                    sp.active = true;
                    sp.opacity = 255;
                    sp.play(0, true);       //TODO 默认循环

                    spList.push(sp);
                }
                //
                if (spList.length > 0) {
                    this.randomEventSpineMap.put(randomConfigId, spList);
                }
            }
        });
    }


    /**
     * 飘字显示
     * @param actorId 
     * @param config 
     */
    private addRandomEventText(
        actorId: number,
        config: CDRandomEvent
    ): void {

        if (config.text === 0) {
            return;
        }

        const desc = LanguageUtils.getV(config.text, null);
        if (!desc || desc.length <= 0) {
            return;
        }

        let x = 0;
        let y = 0;
        let wordSize = 28;

        switch (config.textTarget) {
            default:
                console.error('unknown random event text target type = ' + config.textTarget);
                break;

            case E_BRE_TextTarget.Self:
                {
                    const offset = this.getShowInfoOffset(actorId);
                    x = this.getActorPosX(actorId) + offset.x;
                    y = this.getActorPosY(actorId) + offset.y;
                }
                break;

            case E_BRE_TextTarget.Enemy:
                {
                    const enemyActorId = this.battleData.getEnemyActorId(actorId);
                    const offset = this.getShowInfoOffset(enemyActorId);
                    x = this.getActorPosX(enemyActorId) + offset.x;
                    y = this.getActorPosY(enemyActorId) + offset.y;
                }
                break;

            case E_BRE_TextTarget.SceneMiddle:
                wordSize = 56;
                break;
        }

        //颜色
        let color = cc.Color.BLACK;

        {
            switch (config.textType) {
                default:
                    console.error('unknown random event text type = ' + config.textTarget);
                    break;

                case E_BRE_TextType.Normal:
                    color = cc.Color.WHITE;
                    break;

                case E_BRE_TextType.Positive:
                    color = ApiUtils.rgba(0xfff32f);
                    break;

                case E_BRE_TextType.Negative:
                    color = ApiUtils.rgba(0xff1e48);
                    break;
            }
        }

        if (config.textTarget === E_BRE_TextTarget.SceneMiddle) {
            const label = new Label(desc, color, wordSize, true);
            this.addBigWordShowInSceneMiddle(label);
        }
        else {
            const label = new Label(desc, color, wordSize, true);
            this.addDriftingNode(label, x, y, E_BattleZIndex.SkillName, 0, 50, 300);
        }
    }

    /**
    * 随机事件失效
    * @param actorId 
    * @param randomConfigId 
    */
    protected listenRandomEventNative(
        actorId: number,
        randomConfigId: number
    ): void {

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const config = CDRandomEvent.getData(randomConfigId);
        if (!config) {
            return;
        }

        //特效
        {
            const url = config.effect.trim();
            if (url.length > 0) {
                const list = this.randomEventSpineMap.remove(randomConfigId);
                if (list) {
                    for (let i = list.length - 1; i >= 0; i--) {
                        list[i].destroy();
                    }
                }
            }
        }
    }


    /**
     * 显示红色底
     * @param showNode 
     */
    private addBigWordShowInSceneMiddle(
        showNode: cc.Node,
        time = E_TimeConfig.Second
    ): void {

        const textBg = new cc.Node();
        textBg.x = 0;
        textBg.y = 0;
        textBg.zIndex = 1;
        this.topTipLayer.addChild(textBg);
        ITimer.once(time, textBg, () => {
            textBg.destroy();
        });

        //底色
        {
            const bg = new cc.Node();
            bg.x = 0;
            bg.y = 0;
            bg.width = WndMgr.getScreenWidth();
            bg.zIndex = 2;
            textBg.addChild(bg);

            const sp = bg.addComponent(cc.Sprite);
            sp.type = cc.Sprite.Type.SLICED;
            bg.width = WndMgr.getScreenWidth();

            Loader.loadDynamicSprite(bg, 'com_res/battle_fight/boss_coming/battle_boss_01', () => {
                bg.width = WndMgr.getScreenWidth();
            });
        }

        //文字
        showNode.x = 0;
        showNode.y = 0;
        showNode.zIndex = 2;
        textBg.addChild(showNode);
    }


    /**
    * 连击
    * @param actorId 
    */
    protected listenCrit(actorId: number): void {
        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }
        const label = new Label('暴击', cc.Color.RED, 50, true);
        this.createSpecialEvent(actorId, label);
    }


    /**
     * 格挡
     * @param actorId 
    */
    protected listenBlock(actorId: number): void {
        if (!actorId) {
            return;
        }

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const label = new Label('格挡', cc.Color.WHITE, 50, true);
        this.createSpecialEvent(actorId, label);
    }


    /**
    * 闪避
    * @param actorId 
    */
    protected listenDodge(actorId: number): void {
        if (!actorId) {
            return;
        }

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const label = new Label('闪避', cc.Color.ORANGE, 50, true);
        this.createSpecialEvent(actorId, label);
    }


    /**
     * 连击
     * @param actorId 
     * @param dribbleCount 
     * @returns 
     */
    protected listenDribble(
        actorId: number,
        dribbleCount: number
    ): void {

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const label = new Label('连击x' + dribbleCount, cc.Color.YELLOW, 50, true);
        this.createSpecialEvent(actorId, label);
    }


    /**
     * 特殊状态提示
     * @param id 
     * @param node 
     */
    protected createSpecialEvent(id: number, node: cc.Node): void {
        const offset = this.getShowInfoOffset(id);
        const x = this.getActorPosX(id) + offset.x;
        const y = this.getActorPosY(id) + offset.y;
        this.addDriftingNode(node, x, y, E_BattleZIndex.CritDodgeEtc, 0, 50, 300);
    }


    /**
     * 护盾状态变更
     * @param id 
     * @param have 
     */
    protected listenShieldStatusUpdate(id: number, have: boolean): void {
        // const shield = this.shieldMap.get(id);
        // if ((shield) && have || (!shield && !have)) {
        //     return;
        // }

        // if (shield && !have) {
        //     shield.active = false;
        //     this.actorSpineList.push(shield);
        //     this.shieldMap.remove(id);
        //     return;
        // }


    }


    /**
     * 技能间隔时间
     * @param effectId 
     * @param endTime 
     */
    protected listenUpdateSkillEffectEndTime(
        effectId: number,
        endTime: number
    ): void {
        if (!effectId) {
            return;
        }

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const effect = this.buffIconMap.get(effectId);
        if (!effect) {
            return;
        }

        effect.endTime = endTime;
    }


    /**
     * 技能效果-变更
     * @param effectId 
     * @param active 
     * @param configId 
     * @returns 
     */
    protected listenActiveSkillEffect(
        effectId: number,
        active: boolean,
        configId: number
    ): void {

        if (!effectId) {
            return;
        }

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        if (configId) {
            const effect = this.buffIconMap.get(effectId);
            if (effect) {
                if (active) {
                    const pt = this.battleLogic.curBattle.attrs[E_ClientBattleDataAttr.PlayTime];
                    effect.activeTime = pt;
                }
                else {
                    effect.activeTime = 0;
                }
            }
        }

        if (active) {
            this.skillEffectActiveMap.put(effectId, true);
        }
        else {
            this.skillEffectActiveMap.remove(effectId);
        }

        const sp = this.skillEffectSpineMap.get(effectId);
        if (sp) {
            sp.active = active;
        }
    }


    /**
     * 技能效果-删除
     * @param effectId 
     */
    protected listenDestroySkillEffect(effectId: number): void {
        if (!effectId) {
            return;
        }

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const sp = this.skillEffectSpineMap.remove(effectId);
        this.setSpineUnUse(sp);
    }


    /**
     * 角色存活
     * @param actorId 
     * @returns 
     */
    private isActorActive(actorId: number): boolean {
        let ok = false;
        do {
            if (!this.battleData || this.battleData.destroyed) {
                break;
            }
            const actor = this.battleData.actorMap.get(actorId);
            if (!actor || actor.destroyed) {
                break;
            }
            ok = true;
        }
        while (false);
        return ok;
    }


    /**
    * 创建特效
    * @param actorId 
    * @param config 
    * @param sp 
    */
    private initSpineEffect(
        actorId: number,
        effectId: number,
        config: CDSkillEffect,
        sp: Spine
    ): void {

        const x = this.getActorPosX(actorId);
        const y = this.getActorPosY(actorId);

        sp.x = x;
        sp.y = y;
        sp.active = true;
        sp.opacity = 255;

        const effectSize = config ? config.effectSize : 0;
        const effectOffset = config ? config.effectOffset : null;
        const effectDelay = config ? config.effectDelay : 0;

        if (effectSize > 0) {
            sp.scale = effectSize / 100;
        }

        //偏移
        if (effectOffset && effectOffset.length > 0) {
            const actor = this.battleData.actorMap.get(actorId);
            if (actor && actor.attrs[E_ClientActorAttr.Camp] === E_Camp.Left) {
                sp.x += effectOffset[0];
            }
            else {
                sp.x -= effectOffset[0];
            }
            sp.y += effectOffset[1];
        }

        const bd = this.battleData;
        let play: Function = null;

        if (effectId > 0 && config && config.last > 0) {
            //长期
            play = () => {
                //异步之后可能已经换了一次战斗
                if (bd === this.battleData && this.isActorActive(actorId)) {
                    sp.play(0, true);
                    sp.active = this.skillEffectActiveMap.get(effectId) === true;
                    this.skillEffectSpineMap.put(effectId, sp);
                }
                else {
                    this.setSpineUnUse(sp);
                }
            };
        }
        else {
            //一次性
            play = () => {
                sp.play(0, false, 1, true);
                sp.onceAutoHold(() => {
                    this.setSpineUnUse(sp);
                }, 0, false);
            };
        }

        if (effectDelay && effectDelay > 0) {
            ITimer.once(effectDelay, sp, play);
        }
        else {
            play();
        }
    }


    /**
     * 创建特效
     * @param actorId 
     * @param effectId 
     * @param config 
     * @param url 
     * @returns 
     */
    private createSpineEffect(
        actorId: number,
        effectId: number,
        config: CDSkillEffect,
        url: string,
    ): void {

        if (!url) {
            return;
        }
        url = url.trim();
        if (url.length <= 0 || url === '0') {
            return;
        }

        const fullUrl = Spine.getSpineFullUrl(url + '/' + url);
        const unUseSpineList = this.unUseSpineList;

        for (let i = unUseSpineList.length - 1; i >= 0; i--) {
            const sp = unUseSpineList[i];
            if (sp.url === fullUrl) {
                unUseSpineList.splice(i, 1);
                this.initSpineEffect(actorId, effectId, config, sp);
                return;
            }
        }

        Spine.createAsync(fullUrl, (sp: Spine) => {
            if (!sp) {
                return;
            }

            sp.zIndex = E_BattleZIndex.SkillEffect;
            this.actorLayer.addChild(sp);

            if (this.isActorActive(actorId)) {
                this.initSpineEffect(actorId, effectId, config, sp);
            }
            else {
                this.setSpineUnUse(sp);
            }
        }, this.actorLayer);
    }


    /**设置spine未使用 */
    private setSpineUnUse(sp: Spine): void {
        if (!sp || !sp.isValid) {
            return;
        }

        sp.active = false;
        this.unUseSpineList.push(sp);

        //数量不多
        if (this.unUseSpineList.length < 10) {
            return;
        }

        //类型不需要
        if (!this.battleLogic
            || (this.battleLogic.reportType !== E_BattleReportType.MainStage && this.battleLogic.reportType !== E_BattleReportType.RandomEvent)) {
            return;
        }

        //检测间隔
        if (ITimer.getFrameTime() - this.lastClearUnUseSpineResTime < E_TimeConfig.Second * 32) {
            return;
        }

        ITimer.callLater(this, this.clearUnUseSpineRes);
    }


    /**
     * 清除spine资源
     */
    private clearUnUseSpineRes(): void {

        const list = this.unUseSpineList;
        const map = BattleLayer.spineUseSizeMap;

        this.lastClearUnUseSpineResTime = ITimer.getFrameTime();
        map.clear();

        for (let i = list.length - 1; i >= 0; i--) {
            map.put(this.unUseSpineList[i].url, true);
        }

        //未使用的资源太多
        const ks = map.getKeys();
        let imgSize = 0;

        for (let i = ks.length - 1; i >= 0; i--) {
            imgSize += Spine.getSpineResImageSize(ks[i]);
        }

        if (imgSize < SPINE_MAX_UN_USE_IMAGE_SIZE * 0.5) {
            return;
        }

        //释放
        for (let i = list.length - 1; i >= 0; i--) {
            list[i].destroy();
        }
        list.length = 0;
    }


    /**
     * 技能效果-添加
     * @param senderActorId 
     * @param recverActorId 
     * @param skillId 
     * @param skillConfigId 
     * @param effectId 
     * @param effectConfigId 
     * @returns 
     */
    protected listenAddSkillEffect(
        senderActorId: number,
        recverActorId: number,
        skillId: number,
        skillConfigId: number,
        effectId: number,
        effectConfigId: number,
    ): void {

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        this.skillEffectActiveMap.put(effectId, true);

        const skillConfig = CDSkill.getData(skillConfigId);
        const skillEffectConfig = CDSkillEffect.getData(effectConfigId);

        if (senderActorId) {
            if (skillConfig) {
                this.createSpineEffect(senderActorId, effectId, skillEffectConfig, skillConfig.selfBattleEffect);
            }
        }

        if (recverActorId) {
            if (skillConfig) {
                this.createSpineEffect(recverActorId, effectId, skillEffectConfig, skillConfig.enemyBattleEffect);
            }
            if (skillEffectConfig && skillEffectConfig.hitResource.length > 0) {
                this.createSpineEffect(recverActorId, effectId, skillEffectConfig, skillEffectConfig.hitResource);
            }

            //图标显示
            if (effectConfigId) {
                const config = CDSkillEffect.getData(effectConfigId);
                if (config && config.icon) {
                    let effect = this.buffIconMap.get(effectId);
                    if (!effect) {
                        effect = ClientBattleEffectIcon.create();
                        effect.effectId = effectId;
                        effect.icon = config.icon;
                        effect.actorId = recverActorId;
                        effect.configId = effectConfigId;
                        this.buffIconMap.put(effectId, effect);
                    }
                    const pt = this.battleLogic.curBattle.attrs[E_ClientBattleDataAttr.PlayTime];
                    effect.createTime = pt;
                    effect.activeTime = pt;
                    effect.endTime = pt + config.last;
                }
            }
        }
    }


    /**
     * 角色施法
     * @param id 
     * @param skillId 
     * @param skillConfigId 
     * @param dribble 
     * @returns 
     */
    protected listenBattleActorReleaseSkill(
        id: number,
        skillId: number,
        skillConfigId: number,
        dribble: boolean
    ): void {

        const config = CDSkill.getData(skillConfigId);
        if (!config) {
            return;
        }

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        //技能名
        if (config.name > 0) {
            // const skillName = LanguageUtils.getV(config.name);
            // const label = new Label(skillName, cc.Color.YELLOW, 36, true);
            // const x = this.getActorPosX(id);
            // const y = this.getActorPosY(id);
            //this.addDriftingNode(label, x, y, E_BattleZIndex.SkillName, 0, 50, 1280);
        }

        const spine = this.actorSpineMap.get(id);
        if (!spine) {
            return;
        }

        //TODO 判定需要修改
        if (config.animation > 0) {

        }

        //被动技能不播放动画
        if (config.type === E_SkillType.Passive) {
            return;
        }

        //播放动作
        if (spine.getPlayingActionName() === 'idle') {

            if ((this.battleLogic.reportType !== E_BattleReportType.MainStage
                && this.battleLogic.reportType !== E_BattleReportType.RandomEvent)
                || (WndGameMain.curOpenPageIndex === E_GameMainPage.Battle
                    && WndMgr.isInTop(WndGameMain))
            ) {
                //在最上层才播放
                const actor = this.battleData.actorMap.get(id);
                if (actor && actor.attrs[E_ClientActorAttr.ActorType] !== E_ActorType.Pet) {    //宠物普通攻击无音效
                    AudioMgr.play('skill_release', null, false, E_Consts.EFFGROUP);
                }
            }

            const count = spine.play('attack_01', false);
            spine.onceAutoHold(() => {
                if (count === spine.getPlaySetCount()) {
                    spine.play('idle', true);
                }
            }, 0, false);
        }
    }


    /**
     * 角色死亡
     * @param actorId 
     */
    protected listenActorDead(actorId: number): void {
        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        let time = 1680;
        const spine = this.actorSpineMap.get(actorId);

        if (spine) {
            spine.play('dead', false);
            time = spine.getPlayOverTime();
            IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, (logic, success, code, drop) => {
                let data = this.dealRewardDt(drop);
                this.addRewardItem(data, spine);
                return true;
            });
            ITimer.once(time, spine, () => {
                cc.tween(spine).to(1, { opacity: 0 }).start();
            });
        }

        const info = this.actorInfoMap.get(actorId);
        if (info) {
            cc.tween(info).to(time / 1000, { opacity: 0 }).start();
        }
    }


    /**
     * 击杀怪物 添加掉落表现
     * @param data 
     * @param spineNode 
     */
    private addRewardItem(data: SDDrop, spineNode: cc.Node) {
        //掉落动画
        let action = (node) => {
            let offsetX = -50;
            let offsetY = 50
            cc.tween(node)
                .by(0.1, { x: offsetX, y: offsetY })
                .by(0.1, { y: -offsetY })
                .to(0.5, { opacity: 0 })
                .call(() => {
                    node.destroy();
                })
                .start()
        }

        if (data) {
            const uniqIDLen = data.getUniqIDLength();
            let showIndex = 0;
            //只显示金币和装备
            const addShow = (type: E_ItemType, id: number, num: number) => {

                if (type == E_ItemType.Equip) {
                    Loader.loadRes('prefabs/ui/wupinkuang_01', cc.Prefab, (err: any, res: cc.Prefab) => {
                        let randomX = MathUtils.random(-50, 50);
                        let randomY = MathUtils.random(-50, 50);
                        const node = NodeUtils.instantiate(res);
                        node.scale = 0.6;
                        node.x = spineNode.x + randomX;
                        node.y = spineNode.y + 30 + randomY;
                        this.actorLayer.addChild(node);
                        ComItemNodeUtils.updateInfo(type, id, node, undefined, 0, false, showIndex >= uniqIDLen, num);
                        action(node);
                        showIndex++;
                    });
                } else if (id === E_ItemID.Copper) {
                    let itemConfig = CDItem.getData(id);
                    const url = WndIconUtils.getItemIconUrl(itemConfig);
                    //创建三个金币
                    for (let i = 0; i < 3; ++i) {
                        let itemNode = new cc.Node;
                        itemNode.addComponent(cc.Sprite);
                        Loader.loadDynamicSprite(itemNode, url, () => {
                            let randomX = MathUtils.random(-100, 100);
                            let randomY = MathUtils.random(-50, 50);
                            itemNode.scale = 0.6;
                            itemNode.x = spineNode.x + randomX;
                            itemNode.y = spineNode.y + 30 + randomY;
                            this.actorLayer.addChild(itemNode);
                            action(itemNode);
                        });
                    }
                }
            };
            //唯一性
            {
                const idList = data.uniqIds;
                for (let itemType = 0, len = idList.length; itemType < len; itemType++) {
                    const list = idList[itemType];
                    for (let i = 0, l2 = list.length; i < l2; i++) {
                        addShow(itemType, list[i], 0);
                    }
                }
            }
            //可叠加道具
            {
                const ks = data.itemMap.getKeys();
                const vs = data.itemMap.getValues();
                for (let i = 0, len = ks.length; i < len; i++) {
                    const config = CDItem.getData(ks[i]);
                    if (config) {
                        addShow(config.itemType, ks[i], vs[i]);
                    }
                    else {
                        console.error('drop info error , drop id = ' + ks[i] + '.');
                    }
                }
            }
        }
    }


    /**
     * 处理奖励数据
     * @param data 
     * @returns 
     */
    private dealRewardDt(data: string): SDDrop {
        let rewardDt: SDDrop = null;
        //处理奖励数据
        if (data) {
            //解析json
            rewardDt = SDDrop.create();
            try {
                rewardDt.initByDropString(data);
            }
            catch (e) {
                SuspendTip.add('解析奖励数据失败');
                rewardDt.destroy();
                rewardDt = null;
            }
        }
        return rewardDt;
    }


    /**
     * 更新血量
     * @param id 
     * @param v 
     * @param maxv 
     * @param dv 
     * @param fromtype 
     * @param param
     */
    protected updateHp(
        id: number,
        v: number,
        maxv: number,
        dv: number,
        fromtype: number,
        param: BattleFightParam
    ): void {

        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }

        const info = this.actorInfoMap.get(id);
        if (info) {
            const bar = NodeUtils.getChildByName(info, 'bar_hp');
            if (bar.active) {
                const label = NodeUtils.getChildByName(info, 'label_hp').getComponent(cc.Label);
                label.string = Math.floor(v) + '/' + Math.floor(maxv);

                const width = ((v >= maxv || 0 === maxv) ? 1 : MathUtils.clamp(v / maxv, 0, 1)) * HP_MANA_BAR_MAX_WIDTH;
                cc.tween(bar).to(BAR_TWEEN_UPDATE_TIME, { width: width }).start();
            }
            if (this.isMainStagePlayer(id)) {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.HpUpdate));
            }
        }

        const spine = this.actorSpineMap.get(id);
        if (!spine) {
            return;
        }

        if (0 !== fromtype && (dv || 0 === dv)) {
            let label: Label;
            let crit = false;
            if (dv > 0 || (0 === dv && fromtype === 1)) {
                //治疗
                label = new Label('+' + dv, cc.Color.GREEN, 36, true);
            }
            else {
                //伤害
                crit = param && param.isCrit === true;
                label = new Label('' + dv, cc.Color.RED, crit ? 50 : 36, true);
            }

            const offset = this.getShowInfoOffset(id);
            const x = this.getActorPosX(id) + offset.x;
            const y = this.getActorPosY(id) + offset.y - 50;
            const dx = (Math.random() - 0.5) * 36;
            const dy = 68 + Math.random() * 20;
            const duraction = 200 + Math.random() * 68;
            this.addDriftingNode(label, x, y, E_BattleZIndex.HpMana, dx, dy, duraction);
            this.addRandomEventCoinShotEff(id, cc.v2(x, y));
        }
    }

    /**随机事件金币来袭砖石来袭 击打怪物飘金币and砖石特效 */
    protected addRandomEventCoinShotEff(id: number, pos: cc.Vec2) {
        const actor = this.battleData.actorMap.get(id);
        if (actor && (actor.reportRole.actor.actorType === E_ActorType.Monster)) {
            const randomData = SDRandomEvent.getEventListByType(MyServer.sdPlayer, E_RandomEventType.Game);
            /**小玩法飘icon */
            if (randomData.length > 0) {
                let diamondEventId = 33;
                let coinEventId = 32;

                for (let i = 0; i < randomData.length; ++i) {
                    if (randomData[i].randomEventType !== E_RandomEventType.Game) {
                        continue
                    }
                    for (let j = 0; j < 2; ++j) {
                        let newNode = new cc.Node();
                        newNode.addComponent(cc.Sprite);
                        newNode.x = pos.x;
                        newNode.y = pos.y + 30;
                        newNode.scale = 0.5;
                        newNode.active = false;
                        this.actorLayer.addChild(newNode);
                        if (randomData[i].configId === diamondEventId) {
                            let iconUrl = WndIconUtils.getItemIconUrl(E_ItemID.Diamonds);
                            Loader.loadDynamicSprite(newNode, iconUrl)
                        } else if (randomData[i].configId === coinEventId) {
                            let iconUrl = WndIconUtils.getItemIconUrl(E_ItemID.Copper);
                            Loader.loadDynamicSprite(newNode, iconUrl)
                        }
                        let offs = 100;
                        cc.tween(newNode)
                            .delay(0.2 + j * 0.2)
                            .call(() => {
                                newNode.active = true;
                            })
                            .by(0.2, { y: offs })
                            .by(0.2, { y: (-offs + 70), opacity: -255 })
                            .call(() => {
                                newNode.destroy();
                            })
                            .start();
                    }

                    return;
                }
            }
        }
    }

    /**
    * 更新蓝量
    * @param id 
    * @param v 
    * @param maxv 
    */
    protected updateMana(id: number, v: number, maxv: number): void {
        //属于其他战斗
        if (!this.isMyselfBattle()) {
            return;
        }
        if (this.isMainStagePlayer(id)) {
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.ManaUpdate));
        }
        const info = this.actorInfoMap.get(id);
        if (!info) {
            return;
        }
        const bar = NodeUtils.getChildByName(info, 'bar_mana');
        if (!bar.active) {
            return;
        }

        const label = NodeUtils.getChildByName(info, 'label_mana').getComponent(cc.Label);
        label.string = Math.floor(v) + '/' + Math.floor(maxv);

        const width = ((v >= maxv || 0 === maxv) ? 1 : MathUtils.clamp(v / maxv, 0, 1)) * HP_MANA_BAR_MAX_WIDTH;
        cc.tween(bar).to(BAR_TWEEN_UPDATE_TIME, { width: width }).start();
    }


    /**
     * 添加漂浮字
     * @param node
     * @param x 
     * @param y 
     * @param zIndex 
     * @param dx 
     * @param dy 
     * @param duration 
     */
    protected addDriftingNode(
        node: cc.Node,
        x: number,
        y: number,
        zIndex: number,
        dx: number,
        dy: number,
        duration: number
    ): void {

        node.x = x;
        node.y = y;
        node.zIndex = zIndex;
        this.actorLayer.addChild(node);

        duration /= 1000;

        cc.tween(node)
            .to(duration, { x: x + dx, y: y + dy }) //, { easing: 'sineIn' }
            .call(() => {
                node.destroy();
            })
            .start();

        cc.tween(node).to(duration, { scale: 1.2 }, { easing: 'sineOut' }).start();



        // cc.tween(label).to(duration, { opacity: 32 }, { easing: 'sineOut' }).start();
    }


    //----------------------------------------------------------------------------------------------------------------------------------------------------------

    /**
     * 获取需要载入的spine资源
     * @param bd 
     */
    public static getSpineUrls(bd: ClientBattleData): string[] {
        const urlList = [];
        const list = bd.db.report.getCampValues();
        for (let i = list.length - 1; i >= 0; i--) {
            const vs = list[i].getRoleValues();
            for (let j = 0; j < vs.length; j++) {
                const url = vs[j].actor.model;
                if (-1 === urlList.indexOf(url)) {
                    urlList.push(url);
                }
            }
        }
        return urlList;
    }

}