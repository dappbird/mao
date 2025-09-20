import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDLordGlobal } from "../../data/excel/CDLordGlobal";
import { CDLordPraySkill } from "../../data/excel/CDLordPraySkill";
import { CDLordPraySkillLv } from "../../data/excel/CDLordPraySkillLv";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { E_LordGlobal } from "../../data/defs/lord/E_LordGlobal";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDFuction } from "../../data/server/SDFuction";
import { E_Player, Player } from "../../data/struct/Player";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndRuleTips } from "../com/WndRuleTips";
import { WndIconUtils } from "../utils/WndIconUtils";


/**选中祝福事件 */
const SEL_PRAY_INDEX_EVENT_ID = 'PrayLayer_SEL_PRAY_INDEX_EVENT_ID';


/**
 * 祝福窗体
 */
export default class WndPray extends PrefabUIWnd {
    /**选中的祝福 */
    protected selectedPrayId = -1;

    /**
     * 初始化窗体
     */
    public init(): void {
        this.fullScreen = true;
        this.loadUIPrefab('pray/pray');
    }


    protected initPrefabUI(node: cc.Node): void {

        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.destroy();
            });
        }
        //说明
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndRuleTips.open(LanguageUtils.getV(700004));
            });
        }

        //上窗体
        CommonTop2Layer.init(NodeUtils.getChildByName(node, 'common_top_2'));


        this.initCircle(NodeUtils.getChildByName(node, 'zhufu_bg'));

        const costItemId = CDLordGlobal.getData(E_LordGlobal.PrayItemID).value;
        const detail_bg = NodeUtils.getChildByName(node, 'detail_bg');

        //已有数量
        {
            const bg = NodeUtils.getChildByName(node, 'have_bg');
            const icon = NodeUtils.getChildByName(bg, 'icon');
            const costItemId = CDLordGlobal.getData(E_LordGlobal.PrayItemID).value;
            Loader.loadDynamicSprite(icon, WndIconUtils.getItemIconUrl(costItemId))
            const numl = NodeUtils.getChildByName(bg, 'num').getComponent(cc.Label);
            const update = () => {
                numl.string = StringUtils.getBigNumberShow(MyServer.sdPlayer.getItemNum(costItemId));
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), bg, (k: number) => {
                if (k === costItemId) {
                    update();
                }
            });
        }

        //名称与描述
        {
            const skill_title = NodeUtils.getChildByName(detail_bg, 'skill_title').getComponent(cc.Label);
            const skill_desc = NodeUtils.getChildByName(detail_bg, 'skill_desc').getComponent(cc.RichText);

            const update = () => {
                const id = this.selectedPrayId;
                const player = MyServer.sdPlayer;
                const config = CDLordPraySkill.getData(id);
                const lv = player.getPrayLevel(id);
                const lvConfig = CDLordPraySkillLv.getData(lv + 100 * id);

                if (!config || !lvConfig) {
                    return;
                }

                skill_title.string = LanguageUtils.getV(config.name) + 'Lv.' + lv;

                //技能描述
                let skillDesc = LanguageUtils.getV(config.desc);
                skillDesc = skillDesc.replace('(%s)', lv >= config.maxLv ? '已满级' : StringUtils.getBigNumberShow(config.param + lv * config.paramGrow));
                skillDesc = skillDesc.replace('%s', StringUtils.getBigNumberShow(config.param + (lv - 1) * config.paramGrow));

                //升级需求
                let unlockDesc = SDFuction.getFunctionUnlockString(player, lvConfig.reqUnlockid);
                if (unlockDesc.length > 0) {
                    if (!SDFuction.isUnlock(player, lvConfig.reqUnlockid)) {
                        unlockDesc = '<color=#ff0000>' + unlockDesc + '</c>';
                    }
                    skillDesc += '\n' + LanguageUtils.getV(383) + unlockDesc;
                }
                NodeUtils.updateAlignment(skill_desc.node);
                skill_desc.maxWidth = skill_desc.node.width;
                skill_desc.string = skillDesc;
            };
            IAsync.on(SEL_PRAY_INDEX_EVENT_ID, detail_bg, () => {
                ITimer.callLater(detail_bg, update);
            });
            IAsync.on(Player.EVENT_ID, detail_bg, (k: number) => {
                if (k === E_Player.PRAY_LEVEL) {
                    ITimer.callLater(detail_bg, update);
                }
            });
        }

        //消耗数量 
        {
            const cost_icon = NodeUtils.getChildByName(detail_bg, 'cost_icon');
            const cost_num = NodeUtils.getChildByName(detail_bg, 'cost_num');
            const color = cost_num.color;
            //已有数量
            const bg = NodeUtils.getChildByName(node, 'have_bg');
            const icon = NodeUtils.getChildByName(bg, 'icon');
            let haveNum = NodeUtils.getChildByName(bg, 'num');


            //升级按钮
            const levelUpBtn = NodeUtils.getChildByName(node, 'guide_btn_levelup');
            levelUpBtn.getComponentInChildren(cc.Label).string = LanguageUtils.getV(384);
            Button.addDefaultListener(levelUpBtn, () => {
                this.levelup();
            });

            const update = () => {
                const lv = MyServer.sdPlayer.getPrayLevel(this.selectedPrayId);
                const config = CDLordPraySkill.getData(this.selectedPrayId);
                const lvConfig = CDLordPraySkillLv.getData(lv + this.selectedPrayId * 100);
                if (lvConfig && lv < config.maxLv) {
                    cost_icon.active = cost_num.active = true;
                    const numl = cost_num.getComponent(cc.Label);
                    numl.string = StringUtils.getBigNumberShow(lvConfig.costNum);
                    const costItemId = lvConfig.costItem;
                    Loader.loadDynamicSprite(cost_icon, WndIconUtils.getItemIconUrl(costItemId));
                    Loader.loadDynamicSprite(icon, WndIconUtils.getItemIconUrl(costItemId));
                    haveNum.getComponent(cc.Label).string = StringUtils.getBigNumberShow(MyServer.sdPlayer.getItemNum(costItemId));
                    const enough = MyServer.sdPlayer.getItemNum(costItemId) >= lvConfig.costNum;
                    cost_num.color = enough ? color : cc.Color.RED;

                    const locked = !SDFuction.isUnlock(MyServer.sdPlayer, lvConfig.reqUnlockid);
                    levelUpBtn.gray = !enough || locked;
                }
                else {
                    //满级
                    cost_icon.active = cost_num.active = false;
                    levelUpBtn.gray = true;
                }
            };
            IAsync.on(SEL_PRAY_INDEX_EVENT_ID, cost_num, () => {
                ITimer.callLater(cost_num, update);
            });
            IAsync.on(Player.EVENT_ID, cost_num, (k: number) => {
                if (k === E_Player.PRAY_LEVEL) {
                    ITimer.callLater(cost_num, update);
                }
            });
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), cost_num, (k: number) => {
                if (k === costItemId || k === E_ItemID.Exp) {
                    ITimer.callLater(cost_num, update);
                }
            });
        }

        //默认选中第一个已开启的祝福
        {
            const vs = CDLordPraySkill.datas.getValues();
            for (let i = 0, len = vs.length; i < len; i++) {
                if (MyServer.sdPlayer.getPrayLevel(vs[i].id) > 0) {
                    this.selectedPrayId = vs[i].id;
                    break;
                }
            }
            if (this.selectedPrayId <= 0) {
                this.selectedPrayId = vs[0].id;
            }
            IAsync.dispatch(SEL_PRAY_INDEX_EVENT_ID);
        }
    }


    /**
     * 初始化圆圈
     * @param node 
     */
    protected initCircle(node: cc.Node): void {
        const circleOut = NodeUtils.getChildByName(node, 'circle_out');
        const circleIn = NodeUtils.getChildByName(node, 'circle_inner');
        const light = NodeUtils.getChildByName(node, 'light');
        const lock = NodeUtils.getChildByName(node, 'lock');
        const selected = NodeUtils.getChildByName(node, 'selected');

        //旋转
        // if (1 > 2) 
        {
            const inTime = CDLordGlobal.getData(E_LordGlobal.PrayInsideTime).value;
            const outTime = CDLordGlobal.getData(E_LordGlobal.PrayOutsideTime).value;
            const dt = 360;// / E_TimeConfig.Second;
            const update = () => {
                const now = ITimer.getClientTime();
                circleOut.angle = (now % outTime) / outTime * dt;
                circleIn.angle = -(now % inTime) / inTime * dt;
            };
            ITimer.frameLoop(1, node, update);
        }

        const vs = CDLordPraySkill.datas.getValues();
        const outCount = 10;
        const innerCount = 6;
        const outr = circleOut.children[0].y;
        const innerr = circleIn.children[0].y;
        const outDa = Math.PI / outCount * 2;
        const innerDa = Math.PI / innerCount * 2;

        //初始化n个按钮
        const btns: cc.Node[] = [];
        const locks: cc.Node[] = [];
        const lights: cc.Node[] = [];

        const addBtn = (idx: number) => {
            const r = idx > 9 ? innerr : outr;
            const parent = idx > 9 ? circleIn : circleOut;
            const angle = idx > 9 ? -(innerDa * (idx - 10)) : (outDa * idx);
            const x = r * Math.sin(angle);
            const y = r * Math.cos(angle);

            //选中标志
            {
                const lightFlag = NodeUtils.instantiate(light);
                lightFlag.x = x;
                lightFlag.y = y;
                lightFlag.zIndex = 1;
                lights[idx] = lightFlag;
                parent.addChild(lightFlag);
            }

            //按钮
            {
                const btn = NodeUtils.instantiate(selected);
                btn.x = x;
                btn.y = y;
                btn.zIndex = 2;
                btn.angle = -angle * 180 / Math.PI;
                btns[idx] = btn;
                parent.addChild(btn);
                RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_Pray_Update], RED_TYPE.common, false, vs[idx].id);

                const config = CDLordPraySkill.getData(idx + 1);
                Loader.loadDynamicSprite(btn, WndIconUtils.getPrayIcon(config.icon));

                Button.addDefaultListener(btn, null, null, () => {
                    this.selectedPrayId = vs[idx].id;
                    IAsync.dispatch(SEL_PRAY_INDEX_EVENT_ID);
                });
            }

            //锁标志
            {
                const lockFlag = NodeUtils.instantiate(lock);
                lockFlag.x = x;
                lockFlag.y = y;
                lockFlag.zIndex = 3;
                lockFlag.angle = -angle * 180 / Math.PI;
                // lockFlag.opacity = 127;
                locks[idx] = lockFlag;
                parent.addChild(lockFlag);

                Button.addDefaultListener(lockFlag, null, null, () => {
                    this.selectedPrayId = vs[idx].id;
                    IAsync.dispatch(SEL_PRAY_INDEX_EVENT_ID);
                });
            }
        };

        //外圈
        for (let i = 0, len = vs.length; i < len; i++) {
            addBtn(i);
        }

        //更新显示
        const updateShows = () => {
            const p = MyServer.sdPlayer;
            for (let i = 0, len = vs.length; i < len; i++) {
                lights[i].active = vs[i].id === this.selectedPrayId;
                const id = vs[i].id * 100 + p.getPrayLevel(vs[i].id);
                const config = CDLordPraySkillLv.getData(id);
                const isUnLock = SDFuction.isUnlock(MyServer.sdPlayer, config.reqUnlockid);
                btns[i].active = isUnLock;
                locks[i].active = !isUnLock;
            }
        };

        //监听改变
        updateShows();
        ITimer.frameLoop(1, this, updateShows);
    }


    /**
     * 祝福升级
     */
    protected levelup(): void {
        const id = this.selectedPrayId;
        IAsync.on(Proto.reqPrayLevelup(id), this, (code: number, _id: number, level: number) => {
            const config = CDLordPraySkill.getData(id);
            const namel = LanguageUtils.getV(config.name);
            if (0 === code) {
                SuspendTip.add('祝福' + namel + '成功升到' + level + '级');
            }
            else if (1 === code) {
                SuspendTip.add(namel + '已达到最高级');
            }
            else if (2 === code) {
                const player = MyServer.sdPlayer;
                const lv = player.getPrayLevel(id);
                const config = CDLordPraySkillLv.getData(id * 100 + lv);
                if (!SDFuction.isUnlock(player, config.reqUnlockid)) {
                    SuspendTip.add(SDFuction.getFunctionUnlockString(player, config.reqUnlockid));
                }
            }
            return true;
        });
    }
}