import { Loader } from "../../api/io/Loader";
import { SortUtils } from "../../api/math/SortUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Spine } from "../../api/nodes/Spine";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDStage } from "../../data/excel/CDStage";
import { CDStrength } from "../../data/excel/CDStrength";
import { CDUnitLv } from "../../data/excel/CDUnitLv";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { CEStage } from "../../data/excel_extend/CEStage";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { SDServer } from "../../data/server/SDServer";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndTrialTowerBattle } from "../trial_tower/WndTrialTowerBattle";
import { WndJumpTo } from "../utils/WndJumpTo";
import { WndWorldBossBattle } from "../world_boss/WndWorldBossBattle";
import { E_Consts } from "../../consts/Consts";
import { AudioMgr } from "../../api/audio/AudioMgr";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { WndTrailTower } from "../trial_tower/WndTrialTower";
import { WndWorldBoss } from "../world_boss/WndWorldBoss";
import { BattleLogicNode } from "../battle/BattleLogicNode";
import { E_ClientBattleDataAttr } from "../battle/data/ClientBattleData";

/**战斗结算界面*/
export class WndBattleResult extends PrefabUIWnd {

    private isWin = false; //战斗结果
    private rewardDt: SDDrop = null; //奖励数据
    private battleType: E_BattleReportType; //战斗类型
    strengthDt: CDStrength[] = []; //跳转数据
    battleLogic: BattleLogicNode;

    //初始化
    public init(reward: string, iswin: boolean, type: E_BattleReportType, logic: BattleLogicNode = null): void {
        this.loadUIPrefab('battleResult/battleResult');
        this.isWin = iswin;
        this.battleType = type;
        this.battleLogic = logic;
        this.dealRewardDt(reward);
    }


    public destroy(): boolean {
        if (this.rewardDt) {
            this.rewardDt.destroy();
            this.rewardDt = null;
        }
        return super.destroy();
    }


    //处理奖励数据
    private dealRewardDt(data: string) {
        //拷贝变强数据
        for (let i = 0; i < CDStrength.datas.getValues().length; ++i) {
            this.strengthDt.push(CDStrength.datas.getValues()[i]);
        }
        //处理奖励数据
        if (data) {
            //解析json
            this.rewardDt = SDDrop.create();
            try {
                this.rewardDt.initByDropString(data);
            }
            catch (e) {
                SuspendTip.add('解析奖励数据失败');
                this.close();
                return;
            }
        }
    }

    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        node.on(cc.Node.EventType.TOUCH_END, () => {
            this.close();
        }, this)

        this.setInfo();
    }

    //界面信息
    setInfo() {
        let spinePath = this.isWin ? 'zhandoushengli/zhandoushengli' : 'zhandoushibai/zhandoushibai';
        let musicPath = this.isWin ? 'battle_tongguan' : 'battle_dead';
        let goBtnLbStr = this.isWin ? LanguageUtils.getV(672) : LanguageUtils.getV(676);
        let starNode = NodeUtils.getChildByName(this.prefabUINode, 'starNode');
        let btn_lb = NodeUtils.getChildByName(this.prefabUINode, 'btn_lb');
        let successName = this.battleType == E_BattleReportType.WorldBoss ? 'bossSuccessNode' : 'successNode';
        let successNode = NodeUtils.getChildByName(this.prefabUINode, successName);
        let failNode = NodeUtils.getChildByName(this.prefabUINode, 'failNode');
        let clickTips_lb = NodeUtils.getChildByName(this.prefabUINode, 'clickTips_lb');
        starNode.active = this.isWin ? true : false;
        successNode.active = this.isWin ? true : false;
        failNode.active = this.isWin ? false : true;
        btn_lb.getComponent(cc.Label).string = goBtnLbStr;
        clickTips_lb.getComponent(cc.Label).string = LanguageUtils.getV(673);
        let go_btn = NodeUtils.getChildByName(this.prefabUINode, 'go_btn');
        if (this.battleType == E_BattleReportType.WorldBoss) {
            btn_lb.getComponent(cc.Label).string = LanguageUtils.getV(2603);
        }
        Button.addDefaultListener(go_btn, () => {
            if (!this.isWin) {
                this.close();
            } else {
                this.gotFight();
            }
        })
        this.setDetailInfo();
        this.createSpine(spinePath);
        this.playerMusic(musicPath);
    }

    /**音效 */
    private playerMusic(path: string) {

        AudioMgr.play(path, null, false, E_Consts.EFFGROUP);
    }

    /**胜利失败特效 */
    private createSpine(spinePath: string) {
        let title_sp = NodeUtils.getChildByName(this.prefabUINode, 'title_sp');
        Spine.createAsync(spinePath, (sp) => {
            if (!sp) {
                return;
            }
            title_sp.addChild(sp);
            let aN = this.isWin ? 'zhandoushengli' : 'zhandoushibai';
            sp.play(aN, false);
        }, title_sp)
    }

    //下一关
    private gotFight() {
        if (this.battleType == E_BattleReportType.TrialTower) {
            WndTrialTowerBattle.open();
        }
        // } else if (this.battleType == E_BattleReportType.WorldBoss) {
        //     WndWorldBossBattle.open();
        // }
        this.close();
    }

    //详细信息
    private setDetailInfo() {
        if (this.isWin) {
            if (this.battleType !== E_BattleReportType.WorldBoss) {
                let lv_lb = NodeUtils.getChildByName(this.prefabUINode, 'lv_lb');
                let progressBar = NodeUtils.getChildByName(this.prefabUINode, 'progressBar');
                let exp_lb = NodeUtils.getChildByName(this.prefabUINode, 'exp_lb');

                const lv = MyServer.sdPlayer.playerInfo.level;
                const maxExp = CDUnitLv.getData(lv).exp;
                const exp = MyServer.sdPlayer.getItemNum(E_ItemID.Exp);
                const percent = exp / maxExp;
                lv_lb.getComponent(cc.Label).string = 'Lv.' + lv;
                exp_lb.getComponent(cc.Label).string = StringUtils.getBigNumberShow(exp) + '/' + StringUtils.getBigNumberShow(maxExp);
                progressBar.getComponent(cc.ProgressBar).progress = percent;
            }
            if (this.battleType == E_BattleReportType.WorldBoss) {
                let bosstitle = NodeUtils.getChildByName(this.prefabUINode, 'bosstitle');
                let curDamage = NodeUtils.getChildByName(this.prefabUINode, 'curDamage');
                let highestDamage = NodeUtils.getChildByName(this.prefabUINode, 'highestDamage');
                let curDamageNum = NodeUtils.getChildByName(this.prefabUINode, 'curDamageNum');
                let highDamageNum = NodeUtils.getChildByName(this.prefabUINode, 'highDamageNum');
                const idx = SDServer.getPassWeekDay(MyServer.sdPlayer);
                const stageId = CEStage.worldBossStage.getKeys()[idx];
                let fightName = LanguageUtils.getV(CDStage.getData(stageId).name);
                bosstitle.getComponent(cc.Label).string = '挑战通关' + fightName;
                curDamage.getComponent(cc.Label).string = LanguageUtils.getV(2601);
                highestDamage.getComponent(cc.Label).string = LanguageUtils.getV(2602);
                const wb = MyServer.sdPlayer.worldBoss;
                highDamageNum.getComponent(cc.Label).string = StringUtils.getBigNumberShow(wb.maxScore);
                let curNum = this.battleLogic.curBattle.attrs[E_ClientBattleDataAttr.EnemyHurtCount];
                curDamageNum.getComponent(cc.Label).string = StringUtils.getBigNumberShow(curNum);
                let shilianta_new = NodeUtils.getChildByName(this.prefabUINode, 'shilianta_new');
                shilianta_new.active = wb.maxScore === curNum;
            }

            let icon = NodeUtils.getChildByName(this.prefabUINode, 'icon');
            let reward_content = NodeUtils.getChildByName(this.prefabUINode, 'reward_content');
            //初始化奖励列表
            if (this.rewardDt) {
                const uniqIDLen = this.rewardDt.getUniqIDLength();
                let showIndex = 0;

                //奖励数据显示
                const addShow = (type: E_ItemType, id: number, num: number) => {
                    const item = NodeUtils.instantiate(icon);
                    reward_content.addChild(item);
                    ComItemNodeUtils.updateInfo(type, id, item, undefined, 0, false, showIndex >= uniqIDLen, num);
                    item.active = true;
                    showIndex++;
                };

                //唯一性
                {
                    const idList = this.rewardDt.uniqIds;
                    for (let itemType = 0, len = idList.length; itemType < len; itemType++) {
                        const list = idList[itemType];
                        for (let i = 0, l2 = list.length; i < l2; i++) {
                            addShow(itemType, list[i], 0);
                        }
                    }
                }

                //可叠加道具
                {
                    const ks = this.rewardDt.itemMap.getKeys();
                    const vs = this.rewardDt.itemMap.getValues();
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

            //通关说明
            if (this.battleType !== E_BattleReportType.WorldBoss) {
                let explainItem = NodeUtils.getChildByName(this.prefabUINode, 'explainItem');
                let explain_content = NodeUtils.getChildByName(this.prefabUINode, 'explain_content');
                let explainNode = cc.instantiate(explainItem);
                let explain_lb = explainNode.getChildByName('explain_lb');
                explain_content.addChild(explainNode);
                explainNode.active = true;
                let fightName = ''; //通关名称
                if (this.battleType == E_BattleReportType.TrialTower) {
                    fightName = LanguageUtils.getV(CDStage.getData(MyServer.sdPlayer.trialTower.stageId).name);
                }
                explain_lb.getComponent(cc.Label).string = '挑战通关' + fightName;
            }

            return;
        }

        //挑战失败信息
        let promoteTips_lb = NodeUtils.getChildByName(this.prefabUINode, 'promoteTips_lb');
        let promote_content = NodeUtils.getChildByName(this.prefabUINode, 'promote_content');
        let promote_item = NodeUtils.getChildByName(this.prefabUINode, 'promote_item');
        promoteTips_lb.getComponent(cc.Label).string = LanguageUtils.getV(674);
        SortUtils.quickSort(this.strengthDt, this.sortByMissionOrder2);
        let canShowList = []; //跳转列表数据

        //过滤不满足跳转条件的
        for (let i = 0; i < this.strengthDt.length; ++i) {
            if (MyServer.sdPlayer.playerInfo.level >= this.strengthDt[i].unlockLevel) {
                canShowList.push(this.strengthDt[i]);
            }
        }
        //创建跳转列表
        for (let i = 0; i < canShowList.length; ++i) {
            let item = cc.instantiate(promote_item);
            promote_content.addChild(item);
            //点击跳转
            Button.addDefaultListener(item.getChildByName('promoteGo_btn'), () => {

                let jumpID = parseInt(item.getChildByName('jumpId').getComponent(cc.Label).string);
                if (!WndJumpTo.modelisUnlock(jumpID)) {
                    SuspendTip.add('功能暂未解锁')

                } else {
                    WndJumpTo.process(jumpID, null);
                    if (this.battleType === E_BattleReportType.TrialTower) {
                        if (WndMgr.getWindowsByClass(WndTrailTower)) {
                            WndMgr.close(WndTrailTower);
                        }
                    } else if (this.battleType === E_BattleReportType.WorldBoss) {
                        if (WndMgr.getWindowsByClass(WndWorldBoss)) {
                            WndMgr.close(WndWorldBoss);
                        }
                    }
                    this.close();
                }


            })
            item.getChildByName('promote_lb').getComponent(cc.Label).string = LanguageUtils.getV(this.strengthDt[i].note); //无数据
            item.getChildByName('jumpId').getComponent(cc.Label).string = this.strengthDt[i].jumpId.toString();
            Loader.loadDynamicSprite(item.getChildByName('promote_icon'), 'images/battleResult/' + this.strengthDt[i].icon);
            item.active = true;
        }

    }


    /**
     * 根据order排序
     * @param m1 
     * @param m2 
     */
    private sortByMissionOrder2(m1: CDStrength, m2: CDStrength): number {
        if (m1.order !== m2.order) {
            return m1.order - m2.order;
        }
        return m1.id - m2.id;
    }
}