import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDStage } from "../../data/excel/CDStage";
import { CDStageGlobal } from "../../data/excel/CDStageGlobal";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_StageGlobal } from "../../data/defs/stage/E_StageGlobal";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDMonster } from "../../data/server/SDMonster";
import { SDWorldBoss } from "../../data/server/SDWorldBoss";
import { WorldBoss } from "../../data/struct/WorldBoss";
import { E_Proto } from "../../proto/E_Proto";
import { ProtoUtils } from "../../proto/ProtoUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { BattleLogicNode } from "../battle/BattleLogicNode";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndRuleTips } from "../com/WndRuleTips";
import { WndWorldBossBattle } from "./WndWorldBossBattle";
import { WndWorldBossFirstReward } from "./WndWorldBossFirstReward";
import { WndWorldBossRank } from "./WndWorldBossRank";
import { WorldBossRankData } from "./WorldBossRankData";
import { AudioMgr } from "../../api/audio/AudioMgr";
import { E_Consts } from "../../consts/Consts";



/**
 * 世界boss
 */
export class WndWorldBoss extends PrefabUIWnd {

    public init(): void {
        this.fullScreen = true;
        NodeUtils.addDefaultWidget(this);
        this.loadUIPrefab('boss/boss_main');

        WorldBossRankData.clearData();
        WorldBossRankData.reqRank(0, 2, true, true, (success: boolean) => {
            if (success) {
                if (this.prefabUINode) {
                    this.initPrefabUI(this.prefabUINode);
                }
            }
            else {
                this.close();
                SuspendTip.add('数据请求失败，请稍后重试');
            }
        });

        //不断更新
        ITimer.loop(E_TimeConfig.Second * 10, this, () => {
            if (!ProtoUtils.isInReqing(E_Proto.WorldBossRank)) {
                WorldBossRankData.reqRank(0, 2, true, true);
            }
        });

        //一旦战斗成功，更新数据
        IAsync.on(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, (logic: BattleLogicNode, success: boolean) => {
            if (success && logic.reportType === E_BattleReportType.WorldBoss) {
                WorldBossRankData.clearData(true);
                WorldBossRankData.reqRank(0, 2, true, true);
            }
        });
        let vol = Loader.getLocalStorage(E_Consts.RememberMusicVolumeFlag);
        AudioMgr.play('bgm2', +vol, true, E_Consts.MUSICGROUP);
        AudioMgr.stop('bg');
    }

    protected initPrefabUI(node: cc.Node): void {
        CommonTop2Layer.init(node);
        if (WorldBossRankData.rankData.size() >= 0) {
            this.initUI(node);
        }
    }


    protected initUI(node: cc.Node): void {
        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                let vol = Loader.getLocalStorage(E_Consts.RememberMusicVolumeFlag);
                AudioMgr.stop('bgm2');
                AudioMgr.play('bg', +vol, true, E_Consts.MUSICGROUP);
                this.close();

            });
        }

        //提示按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndRuleTips.open(LanguageUtils.getV(700002));
            });
        }

        //首次挑战奖励
        {
            const btn = NodeUtils.getChildByName(node, 'btn_reward');
            Button.addDefaultListener(btn, () => {
                WndWorldBossFirstReward.open();
            });
        }

        //挑战按钮
        let fightBtn: cc.Node = null;
        {
            const btn = fightBtn = NodeUtils.getChildByName(node, 'guide_worldboss_btn_fight');
            RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_WorldBoss_Update], RED_TYPE.common);
            Button.addDefaultListener(btn, () => {
                this.fight();
            });
        }

        //排行榜按钮
        {
            const btn = fightBtn = NodeUtils.getChildByName(node, 'btn_rank');
            Button.addDefaultListener(btn, () => {
                WndWorldBossRank.open();
            });
        }

        //结算时间
        {
            const word = NodeUtils.getChildByName(node, 'time_out').getComponent(cc.Label);
            const addTime = E_TimeConfig.Hour * CDStageGlobal.getData(E_StageGlobal.WorldBossChallengeEndTime).value;
            const update = () => {
                const now = ITimer.getServerTime();
                const zero = TimerUtils.getDayZeroTime(now);
                const endTime = zero + addTime;
                if (now <= endTime) {
                    word.string = TimerUtils.getTimeDesc(endTime - now, 1) + '后结算';
                    if (fightBtn.gray) {
                        fightBtn.gray = false;
                    }
                }
                else {
                    word.string = '今日已结算';
                    if (!fightBtn.gray) {
                        fightBtn.gray = true;
                    }
                }
            };
            update();
            ITimer.frameLoop(1, word.node, update);
        }

        this.initSpine();
        this.initRank(fightBtn);
    }


    /**
     * 排行榜
     */
    protected initRank(fightBtn: cc.Node): void {
        const node = this.prefabUINode;
        //排名信息
        {
            const rank_bg = fightBtn = NodeUtils.getChildByName(node, 'rank_bg');
            const updateRank = () => {
                const chs = rank_bg.children;
                for (let i = 0; i < 3; i++) {
                    const ch = chs[i].children;
                    const data = WorldBossRankData.rankData.get(i);
                    if (data) {
                        ch[1].getComponent(cc.Label).string = data.player.playerInfo.nickname;
                        ch[2].getComponent(cc.Label).string = StringUtils.getBigNumberShow(data.maxScore);
                    }
                    else {
                        ch[1].getComponent(cc.Label).string = '无';
                        ch[2].getComponent(cc.Label).string = '0';
                    }
                }
            };
            updateRank();
            ITimer.frameLoop(20, rank_bg, updateRank);
        }

        //每日分数和最高
        {
            const label_fight_times = NodeUtils.getChildByName(node, 'label_fight_times').getComponent(cc.Label);
            const day_max_score = NodeUtils.getChildByName(node, 'day_max_score').getComponent(cc.Label);
            const update = () => {
                const wb = MyServer.sdPlayer.worldBoss;
                label_fight_times.string = wb.fightTimes + '';
                day_max_score.string = StringUtils.getBigNumberShow(wb.maxScore);
            };
            update();
            IAsync.on(WorldBoss.TOTAL_EVENT_ID, node, update);
        }
    }


    /**
     * 怪物展示
     */
    protected initSpine(): void {
        const pos = NodeUtils.getChildByName(this.prefabUINode, 'boss_spine_pos');
        const spine_bottom = NodeUtils.getChildByName(pos, 'spine_bottom');
        const word = NodeUtils.getChildByName(pos, 'boss_name').getComponent(cc.Label);
        const boss_img = NodeUtils.getChildByName(this.prefabUINode, 'boss_img');

        boss_img.active = false;
        word.string = '';

        let lastStageId = -1;
        let lastSpineUrl: string = null;
        // let spine: Spine = null;

        // const playIdle = () => {
        //     if (!spine) {
        //         return;
        //     }
        //     spine.play('idle', true);
        //     ITimer.once(E_TimeConfig.Second * 5, spine, playAttack);
        // };

        // const playAttack = () => {
        //     if (!spine) {
        //         return;
        //     }
        //     spine.play('attack_01', false);    //(Math.random() < 0.5) ? 'attack_01' : 'attack_02'
        //     spine.onceAutoHold(playIdle, 0, false);
        // };

        const update = () => {
            const stageId = SDWorldBoss.getStageConfigId(MyServer.sdPlayer);
            if (stageId === lastStageId) {
                return;
            }
            lastStageId = stageId;
            const config = CDStage.getData(stageId);
            if (!config) {
                return;
            }

            word.string = SDMonster.getMonsterName(config.boss);

            let url = SDMonster.getMonsterSpineUrl(config.boss);
            //url = "boss_07/boss_07"
            if (url === lastSpineUrl) {
                return;
            }
            Loader.loadDynamicSprite(boss_img, 'images/boss/bossBg/' + url, () => {
                boss_img.active = true;
            });
            //策划去掉Spine动画
            // Spine.createAsync(url, (sp: Spine) => {
            //     if (!sp) {
            //         return;
            //     }
            //     lastSpineUrl = url;
            //     if (spine) {
            //         spine.destroy();
            //     }
            //     spine = sp;
            //     sp.zIndex = 1;
            //     spine_bottom.scaleX = -1;
            //     spine_bottom.addChild(sp);
            //     playIdle();
            // }, spine_bottom);

        };
        update();
        ITimer.frameLoop(30, pos, update);
    }


    /**
     * 挑战
     */
    protected fight(): void {
        WndWorldBossBattle.open();
    }
}
