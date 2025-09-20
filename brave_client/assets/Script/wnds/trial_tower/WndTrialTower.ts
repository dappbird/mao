import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewInOut } from "../../api/nodes/utils/ScrollViewInOut";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDMonster } from "../../data/excel/CDMonster";
import { CDStage } from "../../data/excel/CDStage";
import { CDStageGlobal } from "../../data/excel/CDStageGlobal";
import { CDUnit } from "../../data/excel/CDUnit";
import { E_StageGlobal } from "../../data/defs/stage/E_StageGlobal";
import { CEStage } from "../../data/excel_extend/CEStage";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDMonster } from "../../data/server/SDMonster";
import { SDPlayer } from "../../data/server/SDPlayer";
import { SDTrainTower } from "../../data/server/SDTrialTower";
import { E_TrialTower, TrialTower } from "../../data/struct/TrialTower";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { RewardScrollViewShow } from "../com/layers/RewardScrollViewShow";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndRuleTips } from "../com/WndRuleTips";
import { WndDescUtils } from "../utils/WndDescUtils";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndTrialBox } from "./WndTrialBox";
import { WndTrialRank } from "./WndTrialRank";
import { WndTrialStageInfo } from "./WndTrialStageInfo";
import { WndTrialTowerBattle } from "./WndTrialTowerBattle";
import { AudioMgr } from "../../api/audio/AudioMgr";
import { E_Consts } from "../../consts/Consts";
import { CDSkill } from "../../data/excel/CDSkill";
import { skillDetailUtil } from "../talent/skillDetailUtil";
import AndroidNativeAds from "../../adapter/AndroidNativeAds";


/**
 * 试练塔
 */
export class WndTrailTower extends PrefabUIWnd {



    /**
     * 构造
     * @param cb 
     */
    public init() {
        this.fullScreen = true;
        NodeUtils.addDefaultWidget(this);
        this.loadUIPrefab('trial_tower/trial_tower');
    }


    /**
     * 初始化ui
     */
    protected initPrefabUI(node: cc.Node): void {
        const top = NodeUtils.getChildByName(node, 'top');
        let vol = Loader.getLocalStorage(E_Consts.RememberMusicVolumeFlag);
        AudioMgr.play('battleBgm', +vol, true, E_Consts.MUSICGROUP);
        AudioMgr.stop('bg');

        // 提示按钮 
        {
            const btn = NodeUtils.getChildByName(top, 'tips');
            Button.addDefaultListener(btn, () => {
                WndRuleTips.open(LanguageUtils.getV(700001));
            });
        }

        // 排行榜按钮
        {
            const btn = NodeUtils.getChildByName(top, 'rank');
            Button.addDefaultListener(btn, () => {
                WndTrialRank.open();
            });
        }

        // 标题
        {
            const biaoti = NodeUtils.getChildByName(top, 'biaoti_lab').getComponent(cc.Label);
            biaoti.string = LanguageUtils.getV(470);
        }

        //底部
        {
            const bottom = NodeUtils.getChildByName(node, 'bottom')
            this.initBottom(bottom);
        }

        //滚动列表
        this.initScrollView();
    }


    /**
     * 初始化scrollview
     */
    private initScrollView() {
        const scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        const cellOut = NodeUtils.getChildByName(this.prefabUINode, 'outer_view_item');
        const cellIn = NodeUtils.getChildByName(this.prefabUINode, 'inner_view_item');
        const stageList = CEStage.trialTowerStage.getKeys();

        cellIn.active = cellOut.active = false;

        //当前层数
        let curStageIdx = 0;
        let lastStageIdx = 0;
        const updateStageIndex = () => {
            curStageIdx = SDTrainTower.getStageIndex(MyServer.sdPlayer.trialTower.stageId);
            if (curStageIdx !== lastStageIdx) {
                lastStageIdx = curStageIdx;
                if (ctrl) {
                    ctrl.updateAll();
                    ScrollViewUtils.scrollItemInVisible(scrollRoot, stageList.length - 1 - curStageIdx - 1, 888, 888);
                }
            }
        };
        updateStageIndex();

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < stageList.length) {
                typeID[0] = 1;
                typeID[1] = stageList.length - 1 - idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, stageIdx: number, cellOut: cc.Node) => {
            const config = CDStage.getData(stageList[stageIdx]);

            //角色
            {
                const bg = NodeUtils.getChildByName(cellOut, 'player_bg');
                const spbg = NodeUtils.getChildByName(bg, 'spine_bg');
                bg.active = curStageIdx === stageIdx;
                spbg.destroyAllChildren();
                if (bg.active) {
                    Spine.createAsync(SDPlayer.getSpineUrl(MyServer.sdPlayer), (sp: Spine) => {
                        if (sp) {
                            sp.play('idle', true);
                            spbg.addChild(sp);
                        }
                    }, spbg);
                }
            }

            //怪物
            {
                const bg = NodeUtils.getChildByName(cellOut, 'monster_bg');
                const spbg = NodeUtils.getChildByName(bg, 'spine_bg');
                bg.active = curStageIdx <= stageIdx;
                spbg.destroyAllChildren();
                if (bg.active) {
                    this.createMonster(config, spbg, curStageIdx === stageIdx);
                }
            }

            //战力
            {
                const title = NodeUtils.getChildByName(cellOut, 'zhanli_title');
                title.getComponent(cc.Label).string = LanguageUtils.getV(471);

                const score = NodeUtils.getChildByName(cellOut, 'zhanli_lab');
                score.getComponent(cc.Label).string = StringUtils.getBigNumberShow(config.fightNeed);
            }

            //层数
            {
                const numLab = NodeUtils.getChildByName(cellOut, 'cengshu_lab');
                numLab.getComponent(cc.Label).string = (stageIdx + 1) + LanguageUtils.getV(481);
            }

            //信息
            {
                const btn = NodeUtils.getChildByName(cellOut, 'btn_info');
                Button.removeDefaultListener(btn);
                Button.addDefaultListener(btn, () => {
                    WndTrialStageInfo.open(config.id);
                });
            }

            //挑战按钮
            let btn_challenge: cc.Node = null;
            {
                let btn = btn_challenge = NodeUtils.getChildByName(cellOut, 'changeBtn');
                if (!btn) {
                    btn = btn_challenge = NodeUtils.getChildByName(cellOut, 'guide_trialChangeBtn');
                }
                Button.removeDefaultListener(btn);
                btn.active = curStageIdx === stageIdx;
                if (btn.active) {
                    btn.getComponentInChildren(cc.Label).string = LanguageUtils.getV(372);
                    btn.name = 'guide_trialChangeBtn';
                    Button.addDefaultListener(btn, () => {
                        this.onChanllenge();
                    });
                }
            }

            //奖励
            {
                const rewardBg = NodeUtils.getChildByName(cellOut, 'reward_bg');
                rewardBg.active = curStageIdx === stageIdx;
                if (rewardBg.active) {
                    //长度重置，自适应页面大小
                    {
                        rewardBg.width = (rewardBg.parent.width - btn_challenge.width) / 2;
                        rewardBg.x = -btn_challenge.width / 2 - rewardBg.width / 2;
                    }

                    const sv = NodeUtils.getChildByName(rewardBg, 'scroll_view_root_inner');
                    const innerScrollView = sv.getComponentInChildren(cc.ScrollView);
                    RewardScrollViewShow.init(config.bossReward, rewardBg, cellIn, WndTrailTower.getCellInComItem, innerViewConfig);
                    ScrollViewInOut.setOuterScrollView(innerScrollView, outterScrollView);
                }
            }

            //遮罩
            {
                const maskFog = cc.find('mask_fog', cellOut);
                maskFog.active = curStageIdx < stageIdx;
            }

            //已完成标记
            {
                const doneTip = NodeUtils.getChildByName(cellOut, 'done_tip');
                doneTip.active = curStageIdx > stageIdx;
                if (doneTip.active) {
                    const title = NodeUtils.getChildByName(doneTip, 'tongguan_lab');
                    title.getComponent(cc.Label).string = LanguageUtils.getV(473);
                }
            }
        }

        const viewConfig: ScrollViewConfiguration = {
            rowColSize: 1,
            cellDy: 0,
            paddingTop: 0,
            paddingDown: 0,
            initScrollToRightOrBottom: true,
            dynamicReplace: true
        };
        const ctrl = ScrollViewUtils.createCells(scrollRoot, cellOut, getCellTypeID, updateCell, true, viewConfig);
        const outterScrollView = scrollRoot.getComponentInChildren(cc.ScrollView);
        const innerViewConfig: ScrollViewConfiguration = { rowColSize: 1, cellDx: 10, paddingTopRatio: 1, paddingLeft: 10 };

        ctrl.resetCapacity(stageList.length);

        //滚动到指定层
        ITimer.frameOnce(3, scrollRoot, () => {
            ScrollViewUtils.scrollItemInVisible(scrollRoot, stageList.length - 1 - curStageIdx - 1, 888, 888);
        });


        //层数上升
        IAsync.on(TrialTower.EVENT_ID, scrollRoot, (idx: E_TrialTower) => {
            if (idx === E_TrialTower.STAGE_ID) {
                updateStageIndex();
            }
        });
    }


    /**
   * 通用物品框
   * @param cell 
   */
    private static getCellInComItem(cell: cc.Node): cc.Node {
        return cell.children[0];
    }


    /**
     * 创建怪物
     * @param config 
     * @param bg 
     * @param isCurrent 
     */
    private createMonster(config: CDStage, bg: cc.Node, isCurrent: boolean): void {
        const prefab = NodeUtils.getChildByName(bg.parent, 'prefab');
        if (!prefab) {
            return;
        }

        const ids = [];
        if (config.monsters.length > 0) {
            ids.push(config.monsters[0]);
        }
        if (config.boss) {
            ids.push(config.boss)
        }

        const itemList: cc.Node[] = [];

        const loaded = (sp: Spine, idx: number) => {
            if (!sp) {
                return;
            }

            const newItem = itemList[idx];
            newItem.active = true;

            const spbg = NodeUtils.getChildByName(newItem, 'spine_bg');
            if (!spbg) {
                return;
            }
            sp.play('idle', true);
            sp.setScale(-1, 1);
            spbg.addChild(sp);

            const name_bg = NodeUtils.getChildByName(newItem, 'name_bg');
            const namev = NodeUtils.getChildByName(name_bg, 'word_level');
            const monsterConfig = CDMonster.getData(ids[idx]);
            const unitConfig = CDUnit.getData(monsterConfig.unitID);
            namev.getComponent(cc.Label).string = monsterConfig.level + '级';

            const monsterIcon = NodeUtils.getChildByName(name_bg, 'icon');
            Loader.loadDynamicSprite(monsterIcon, WndIconUtils.getPetTypeIcon(unitConfig.petType));
        };

        for (let i = 0, len = ids.length; i < len; i++) {
            const newItem = itemList[i] = NodeUtils.instantiate(prefab);
            newItem.active = false;
            newItem.x = 0;
            newItem.y = 0;
            newItem.zIndex = i + 1;
            bg.addChild(newItem);
            Spine.createAsync(SDMonster.getMonsterSpineUrl(ids[i]), loaded, newItem, i);
        }
    }


    /**
     * 初始化状态
     */
    private initBottom(bottom: cc.Node) {

        // 每日宝箱
        {
            const btn = NodeUtils.getChildByName(bottom, 'baox');
            RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_TrialBox_Update], RED_TYPE.common);
            Button.addDefaultListener(btn, () => {
                const stageId = MyServer.sdPlayer.trialTower.stageId;
                if (SDTrainTower.getStageIndex(stageId) === 0) {
                    SuspendTip.add(LanguageUtils.getV(493));
                }
                else {
                    WndTrialBox.open();
                }
            });
        }

        // 返回按钮
        {
            const btn = NodeUtils.getChildByName(this.prefabUINode, 'btn_back');
            Button.addDefaultListener(btn, () => {
                let vol = Loader.getLocalStorage(E_Consts.RememberMusicVolumeFlag);
                AudioMgr.stop('battleBgm');
                AudioMgr.play('bg', +vol, true, E_Consts.MUSICGROUP);
                this.close();
            });
        }
        const freeCount = CDStageGlobal.getData(E_StageGlobal.TrainTowerRefreshFree).value;
        // 刷新按钮
        {
            const btn = NodeUtils.getChildByName(bottom, 'refresh');
            btn.children[0].getComponent(cc.Label).string = LanguageUtils.getV(375);
            Button.addDefaultListener(btn, () => {
                const buff = MyServer.sdPlayer.trialTower.buff;
                if (buff.freeRefreshUse >= freeCount) {
                    let fail = () => {
                        SuspendTip.add('观看广告失败,请重试.')
                    }
                    let success = () => {

                    }
                    AndroidNativeAds.showRewardVideoAd({ success, fail });
                } else {
                    this.refreshBuffMT();
                }
            });

            const costBg = NodeUtils.getChildByName(btn, 'cost_bg');

            const update = () => {
                const buff = MyServer.sdPlayer.trialTower.buff;
                if (buff.freeRefreshUse >= freeCount) {
                    costBg.active = true;
                    btn.children[0].x = 30;
                }
                else {
                    costBg.active = false;
                }
            }
            update();
            IAsync.on(TrialTower.EVENT_ID, bottom, (idx: number) => {
                if (idx === E_TrialTower.BUFF) {
                    update();
                }
            });
        }

        // 刷新BUFF
        {
            const title = NodeUtils.getChildByName(bottom, 'title');
            const st = NodeUtils.getChildByName(title, 'self_title').getComponent(cc.Label);
            const sc = NodeUtils.getChildByName(title, 'self_content').getComponent(cc.RichText);
            const et = NodeUtils.getChildByName(title, 'enemy_title').getComponent(cc.Label);
            const ec = NodeUtils.getChildByName(title, 'enemy_content').getComponent(cc.RichText);

            st.string = LanguageUtils.getV(474);
            et.string = LanguageUtils.getV(475);

            const refreshBuff = () => {
                const buff = MyServer.sdPlayer.trialTower.buff;
                if (buff.selfBuff > 0) {
                    let curLv = 1;
                    let skillDes = WndDescUtils.getSkillDesc(buff.selfBuff, curLv);
                    sc.string = skillDes;
                    sc.node.active = true;
                }
                else {
                    sc.node.active = false;
                }
                if (buff.enemyBuff > 0) {
                    let curLv = 1;
                    let skillDes = WndDescUtils.getSkillDesc(buff.enemyBuff, curLv);
                    ec.string = skillDes;
                    ec.node.active = true;
                }
                else {
                    ec.node.active = false;
                }
            }

            refreshBuff();
            IAsync.on(TrialTower.EVENT_ID, bottom, (idx: number) => {
                if (idx === E_TrialTower.BUFF) {
                    refreshBuff();
                }
            });
        }
    }


    /**
     * 手动刷新buff
     */
    private refreshBuffMT(): void {
        IAsync.on(Proto.reqTrialTowerRefreshBuff(), this, (code: number) => {
            if (code === 1) {
                SuspendTip.add('刷新次数不足');
            }
            return true;
        });
    }


    /**
     * 挑战
     */
    private onChanllenge(): void {
        WndTrialTowerBattle.open();
    }
}
