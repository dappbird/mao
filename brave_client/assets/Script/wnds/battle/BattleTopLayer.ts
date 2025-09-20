import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { SortUtils } from "../../api/math/SortUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { Tween } from "../../api/tween/Tween";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_GameMainPage } from "../../data/defines/E_GameMainPage";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { E_Camp } from "../../data/defs/server_fight/E_Camp";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { CDUnitLv } from "../../data/excel/CDUnitLv";
import { CEUnitLv } from "../../data/excel_extend/CEUnitLv";
import { MyServer } from "../../data/MyServer";
import { ClientBattleEffectIcon } from "../../data/struct/ClientBattleEffectIcon";
import { E_PlayerInfo, PlayerInfo } from "../../data/struct/PlayerInfo";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndActivity } from "../activity/WndActivity";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { SuspendTip } from "../com/SuspendTip";
import WndGetItemAction from "../getItemAction/WndGetItemAction";
import { WndGameMain } from "../hall/WndGameMain";
import { WndMissionGrowup } from "../mission/WndMissionGrowup";
import { WndnewRecruits } from "../newRecruits/WndnewRecruits";
import WndSettings from "../setting/WndSettings";
import { WndShop } from "../shop/WndShop";
import { WndTurntable } from "../turntable/WndTurntable";
import { WndDescUtils } from "../utils/WndDescUtils";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndWorldBoss } from "../world_boss/WndWorldBoss";
import { WndWorldBossRank } from "../world_boss/WndWorldBossRank";
import { BattleLogicNode } from "./BattleLogicNode";
import { E_ClientActorAttr } from "./data/ClientActor";
import { E_ClientBattleDataAttr } from "./data/ClientBattleData";



/**
 * 战斗顶部信息
 */
export class BattleTopLayer extends cc.Node {

    /**
     * 创建
     * @param parent 
     * @param logic 
     */
    public static create(parent: cc.Node, logic: BattleLogicNode): void {
        Loader.loadRes('prefabs/ui/top', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(parent)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 100;
            parent.addChild(node);

            //初始化ui
            this.initUI(node, logic);

            //延迟出来
            node.opacity = 0;
            ITimer.once(60, node, () => {
                Tween.to(node, { opacity: 255 }, 1000);
            });
        });
    }

    //获取item相对于界面根节点位置
    private static getItemPos(root: cc.Node, targetNode: cc.Node): cc.Vec3 {
        let battle_jinbi = targetNode;
        let wp = battle_jinbi.parent.convertToWorldSpaceAR(battle_jinbi.position);
        //金币移动到的位置
        let np = root.parent.convertToNodeSpaceAR(wp);
        return np;
    }

    //监听飘金币动画
    private static listenGetItemEff(node: cc.Node) {
        let self = this;
        IAsync.on(IAsync.getEventId(E_AsyncEvent.E_getItemEff), node, (idList) => {
            //当前已经打开的窗口是这些的话 屏蔽事件
            let curOpenWnd = WndMgr.getWindowsByClass(WndMissionGrowup)
                || WndMgr.getWindowsByClass(WndWorldBoss)
                || WndMgr.getWindowsByClass(WndWorldBossRank)
                || WndMgr.getWindowsByClass(WndShop)
                || WndMgr.getWindowsByClass(WndTurntable)
                || WndMgr.getWindowsByClass(WndnewRecruits)
                || WndMgr.getWindowsByClass(WndActivity);
            if (curOpenWnd) {
                return;

            }
            let posArr: cc.Vec3[] = [];
            const jinbi = node.getChildByName('jinbi');
            if (jinbi) {
                for (let i = 0; i < jinbi.childrenCount; i++) {
                    const targetNode = jinbi.children[i].children[0];
                    let moveToPos = self.getItemPos(node, targetNode);
                    posArr.push(moveToPos);
                }
            }
            if (posArr.length > 0) {
                WndGetItemAction.open(posArr, idList);
            }
            //return true;
        });
    }

    /**
     * 初始化界面
     * @param node 
     * @param logic 
     */
    private static initUI(node: cc.Node, logic: BattleLogicNode): void {
        //头像
        {
            let battle_renwu = NodeUtils.getChildByName(node, 'battle_renwu');
            let curheadId = MyServer.sdPlayer.playerInfo.headIcon;
            let updateIcon = (iconID: number) => {
                let path = WndIconUtils.getPlayerHeadIconUrl(iconID);
                Loader.loadDynamicSprite(battle_renwu, path);
            }
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ChangeHead), this, (iconID: number) => {
                updateIcon(iconID);
            });
            updateIcon(curheadId);
        }

        this.listenGetItemEff(node);
        //物品数值
        const jinbi = node.getChildByName('jinbi');
        if (jinbi) {
            const ids = CommonTop2Layer.ITEM_IDS;
            for (let i = 0; i < jinbi.childrenCount; i++) {
                const btn = jinbi.children[i].children[0];
                const num = jinbi.children[i].children[1].getComponent(cc.Label);
                const id = ids[i];
                let path = WndIconUtils.getItemIconUrl(id)
                Loader.loadDynamicSprite(btn, path);
                Button.addDefaultListener(btn, () => {
                    this.openAddItem(id);
                });
                const updateNum = (count: number) => {
                    num.string = StringUtils.getBigNumberShow(count || 0);
                };
                updateNum(MyServer.sdPlayer.getItemNum(id));
                IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), num, (uid: number, count: number) => {
                    if (uid === id) {
                        updateNum(count);
                    }
                });
            }
        }

        //角色数值
        const xinxi = node.getChildByName('xinxi');
        if (xinxi) {

            // 头像
            {
                const tx = NodeUtils.getChildByName(xinxi, 'battle_tx');
                const update = () => {
                };
                update();
                IAsync.on(PlayerInfo.EVENT_ID, xinxi, (k: number) => {
                    if (k === E_PlayerInfo.NICKNAME) {
                        update();
                    }
                });
                Button.addDefaultListener(tx, () => {
                    WndSettings.open()
                })
            }

            //名称
            {
                const label = NodeUtils.getChildByName(xinxi, 'player_name').getComponent(cc.Label);
                const update = () => {
                    label.string = MyServer.sdPlayer.playerInfo.nickname;
                };
                update();
                IAsync.on(PlayerInfo.EVENT_ID, xinxi, (k: number) => {
                    if (k === E_PlayerInfo.NICKNAME) {
                        update();
                    }
                });
            }

            //经验
            {
                const bg = NodeUtils.getChildByName(xinxi, 'player_bg_exp');
                const title = NodeUtils.getChildByName(bg, 'title').getComponent(cc.Label);
                const bar = NodeUtils.getChildByName(bg, 'bar');
                const label = NodeUtils.getChildByName(bg, 'label').getComponent(cc.Label);

                const update = () => {
                    let lv = MyServer.sdPlayer.playerInfo.level;
                    const unitLv = CDUnitLv.getData(lv);
                    if (!unitLv) {
                        let maxExp = CDUnitLv.getData(lv - 1).exp;
                        title.string = 'Lv.' + (lv - 1);
                        label.string = maxExp + '/' + maxExp;
                        bar.width = bg.width;
                        return;
                    }
                    const maxExp = unitLv.exp;
                    let exp = MyServer.sdPlayer.getItemNum(E_ItemID.Exp);
                    exp -= CEUnitLv.lvExpCount[lv - 1];
                    title.string = 'Lv.' + lv;
                    label.string = exp + '/' + maxExp;
                    bar.width = bg.width * MathUtils.clamp(exp / maxExp, 0, 1);
                };

                update();
                IAsync.on(PlayerInfo.EVENT_ID, bg, (k: number, lv: number) => {
                    if (k === E_PlayerInfo.LEVEL) {
                        let des = LanguageUtils.getV(2117);
                        des = des.replace('%s', lv.toString());
                        SuspendTip.add(des);
                    }
                })
                IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), bg, (k: number) => {
                    if (k === E_ItemID.Exp) {
                        update();
                    }
                });
            }

            //血条
            {
                const bg = NodeUtils.getChildByName(xinxi, 'player_bg_hp');
                const bar = NodeUtils.getChildByName(bg, 'bar');
                const label = NodeUtils.getChildByName(bg, 'label').getComponent(cc.Label);

                const update = () => {
                    const actor = logic.mainStageActor;
                    if (actor) {
                        const curv = actor.getv(E_ClientActorAttr.Hp);
                        const maxv = actor.getv(E_ClientActorAttr.HpMax);
                        label.string = Math.floor(curv) + '/' + Math.floor(maxv);
                        bar.width = bg.width * MathUtils.clamp(curv / maxv, 0, 1);
                    }
                    else {
                        label.string = '100/100';
                        bar.width = bg.width;
                    }
                };
                update();
                IAsync.on(IAsync.getEventId(E_AsyncEvent.HpUpdate), bg, update);
            }

            //蓝条
            {
                const bg = NodeUtils.getChildByName(xinxi, 'player_bg_mp');
                const bar = NodeUtils.getChildByName(bg, 'bar');
                const label = NodeUtils.getChildByName(bg, 'label').getComponent(cc.Label);

                const update = () => {
                    const actor = logic.mainStageActor;
                    if (actor) {
                        const curv = actor.getv(E_ClientActorAttr.Mana);
                        const maxv = actor.getv(E_ClientActorAttr.ManaMax);
                        label.string = Math.floor(curv) + '/' + Math.floor(maxv);
                        bar.width = bg.width * MathUtils.clamp(curv / maxv, 0, 1);
                    }
                    else {
                        label.string = '100/100';
                        bar.width = bg.width;
                    }
                };
                update();
                IAsync.on(IAsync.getEventId(E_AsyncEvent.ManaUpdate), bg, update);
            }
        }

        // 战斗buff
        this.initBattleBuff(NodeUtils.getChildByName(node, 'buf_icons'), logic);
    }


    /**
     * 初始化战斗buff显示
     * @param node 
     * @param logic 
     */
    public static initBattleBuff(
        node: cc.Node,
        logic: BattleLogicNode,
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
            const actorId = logic.curBattle.getCampPlayerActorId(E_Camp.Left);
            if (actorId) {
                const vs = logic.battleLayer.buffIconMap.getValues();
                for (let i = vs.length - 1; i >= 0; i--) {
                    const effect = vs[i];
                    const pt = logic.curBattle.attrs[E_ClientBattleDataAttr.PlayTime];
                    let remainShowTime = (effect.endTime - effect.createTime) - (pt - effect.createTime);
                    let configId = effect.configId;
                    let buffType = CDSkillEffect.getData(configId).place;
                    let isShowBuff = buffType === 1;
                    if (isShowBuff && effect.activeTime > 0 && effect.actorId === actorId && remainShowTime > 0) {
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
                            this.showBuffDesc(icon, configId);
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
    private static cmpEffect(v1: ClientBattleEffectIcon, v2: ClientBattleEffectIcon): number {
        if (v1.activeTime !== v2.activeTime) {
            return v1.activeTime - v2.activeTime;
        }
        return v1.effectId - v2.effectId;
    }


    /**
     * 打开购买界面
     * @param itemID 
     */
    private static openAddItem(itemID: number): void {

    }


    /**
     * 显示buff
     * @param icon 
     * @param effectConfigId 
     */
    private static showBuffDesc(icon: cc.Node, effectConfigId: number): void {
        const desc = WndDescUtils.getSkillEffectDesc(effectConfigId);
        if (desc) {
            //TODO
            SuspendTip.add(desc);
        }
    }
}