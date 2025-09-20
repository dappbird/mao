import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { Tween } from "../../api/tween/Tween";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_GameBaseAttr } from "../../data/defs/com/E_GameBaseAttr";
import { CDStage } from "../../data/excel/CDStage";
import { MyServer } from "../../data/MyServer";
import { SDBattle } from "../../data/server/SDBattle";
import { SDMonster } from "../../data/server/SDMonster";
import { SDPlayer } from "../../data/server/SDPlayer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { BattleLogicNode } from "./BattleLogicNode";
import { E_ClientBattleDataAttr } from "./data/ClientBattleData";


/**
 * 战斗关卡信息
 */
export class BattleStageInfoLayer extends cc.Node {

    /**关联的战斗节点 */
    protected battleLogic: BattleLogicNode = null;
    /**预制资源 */
    protected prefabNode: cc.Node;

    public constructor(battleNode: BattleLogicNode) {
        super();
        this.battleLogic = battleNode;

        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);

        Loader.loadRes('prefabs/main/battle_stage_info', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);

            //初始化ui
            this.prefabNode = node;
            this.initUI(node);

            //延迟出来
            node.opacity = 0;
            ITimer.once(60, node, () => {
                Tween.to(node, { opacity: 255 }, 1000);
            });
        });
    }


    /**
     * 初始化界面
     * @param node 
     */
    protected initUI(node: cc.Node): void {

        const getStageID = () => {
            const bd = this.battleLogic.curBattle;
            if (!bd) {
                return 0;
            }
            const info = bd.db.report.info;
            const stageID = info.stageId;
            return stageID;
        };

        const getKilled = () => {
            const bd = this.battleLogic.curBattle;
            if (!bd) {
                return 0;
            }
            const info = bd.db.report.info;
            const killed = info.killCount;
            return killed;
        };

        const getStageConfig = () => {
            const stageID = getStageID();
            const stageConfig = CDStage.getData(stageID);
            return stageConfig;
        };

        //关卡名
        {
            const label = NodeUtils.getChildByName(node, 'stage_level_name').getComponent(cc.Label);
            const update = () => {
                const stageConfig = getStageConfig();
                if (!stageConfig) {
                    label.string = '神秘关卡' + getStageID();
                    return;
                }

                switch (this.battleLogic.reportType) {
                    case E_BattleReportType.WorldBoss:
                        label.string = SDMonster.getMonsterName(stageConfig.boss);
                        break;
                    case E_BattleReportType.Arena:
                        label.string = LanguageUtils.getV(1625);
                        break;
                    default:
                        {
                            const v = LanguageUtils.getV(stageConfig.name);
                            label.string = v;
                        }
                        break;
                }
            }
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleResLoadComplete), node, (logic: BattleLogicNode) => {
                if (logic === this.battleLogic) {
                    update();
                }
            });
        }

        //当前进度
        {
            const bar = NodeUtils.getChildByName(node, 'stage_bar');
            const player = NodeUtils.getChildByName(node, 'stage_player');
            const label = NodeUtils.getChildByName(node, 'stage_level_monster').getComponent(cc.Label);
            let barMaxWidth = -bar.x * 2;
            const update = () => {
                switch (this.battleLogic.reportType) {
                    case E_BattleReportType.WorldBoss:
                        {
                            if (this.battleLogic.curBattle) {
                                const bossBarRoot = NodeUtils.getChildByName(node, 'boss_barRoot');
                                const stage_player = NodeUtils.getChildByName(node, 'stage_player');
                                const stage_boos_icon = NodeUtils.getChildByName(node, 'stage_boos_icon');
                                const battle_dikuang = NodeUtils.getChildByName(node, 'battle_dikuang');
                                Loader.loadDynamicSprite(battle_dikuang, 'images/main/boss_xuetiao_cao');
                                bossBarRoot.active = true;
                                stage_player.active = false;
                                stage_boos_icon.active = false;
                                bar.active = false;
                                /**获取每阶进度条伤害总值 */
                                let getBarMaxHarm = () => {
                                    const outList = [];
                                    const skillIDLevels = SDPlayer.getPlayerSkillIdLevels(MyServer.sdPlayer, []);
                                    SDPlayer.getPlayerAttrs(MyServer.sdPlayer, skillIDLevels, outList);
                                    let max = (outList[E_GameBaseAttr.phyAtk] + outList[E_GameBaseAttr.fireAtk] + outList[E_GameBaseAttr.iceAtk] +
                                        outList[E_GameBaseAttr.lightAtk]) * 5;
                                    return max;
                                }
                                /**总伤害 */
                                let maxHarm: number = getBarMaxHarm();
                                /**当前完成进度条次数 */
                                let curCompNum: number = 0;
                                /**累计造成的伤害 */
                                let totalHarm: number = 0;
                                /**单次攻击造成的伤害 */
                                let simpleHarm: number = 0;
                                /**进度最大长度 */
                                barMaxWidth = 392;
                                /**当前执行的进度条父节点 */
                                let curBarRoot: cc.Node = bossBarRoot.children[1];
                                let curBarchild = curBarRoot.children;
                                /**默认红色血条开始 */
                                let curBar: cc.Node = curBarRoot.children[curBarchild.length - 1];
                                /**初始化 */
                                curBar.active = true;
                                curBar.width = barMaxWidth;
                                /**前一次伤害 */
                                let lastv: number = -1;
                                const update = () => {
                                    const curv = this.battleLogic.curBattle.attrs[E_ClientBattleDataAttr.EnemyHurtCount];
                                    if (lastv !== curv) {
                                        simpleHarm = curv - lastv;
                                        totalHarm += simpleHarm;
                                        lastv = curv;
                                        const barWidth = barMaxWidth - (barMaxWidth * MathUtils.clamp(totalHarm / maxHarm, 0, 1));
                                        label.string = StringUtils.getBigNumberShow(curv);
                                        cc.tween(player).to(0.2, { x: barWidth - barMaxWidth / 2 }).start();
                                        cc.tween(curBar).to(0.2, { width: barWidth })
                                            .call(() => {
                                                /**切换血条 */
                                                if (barWidth <= 0) {
                                                    totalHarm = 0;
                                                    curCompNum++;
                                                    /**每五次归零 */
                                                    curCompNum = curCompNum % 5;
                                                    curBar = curBarRoot.children[curBarchild.length - 1 - curCompNum];
                                                    curBar.width = barMaxWidth - barWidth;
                                                    if (curCompNum % 5 == 0) {
                                                        for (let i = 0; i < curBarchild.length; ++i) {
                                                            curBarchild[i].width = barMaxWidth;
                                                        }
                                                    }
                                                }
                                            })
                                            .start();
                                    }
                                };
                                update();
                                ITimer.frameLoop(1, bar, update);
                            }
                            else {
                                label.string = '0/0';
                            }
                        }
                        break;
                    default:
                        {
                            const killed = getKilled();
                            const stageConfig = getStageConfig();
                            if (stageConfig) {
                                const monsterNum = SDBattle.getStageMonsterNum(MyServer.sdPlayer, stageConfig);
                                label.string = killed + '/' + monsterNum;
                                const barWidth = monsterNum > 0 ? (barMaxWidth * MathUtils.clamp(killed / monsterNum, 0, 1)) : barMaxWidth;
                                cc.tween(player).to(0.2, { x: barWidth - barMaxWidth / 2 }).start();
                                cc.tween(bar).to(0.2, { width: barWidth }).start();
                            }
                            else {
                                label.string = killed + '/' + killed;
                                bar.width = barMaxWidth;
                                player.x = 0;
                            }
                        }
                        break;
                }
            }
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleResLoadComplete), node, (logic: BattleLogicNode) => {
                if (logic === this.battleLogic) {
                    update();
                }
            });
        }
    }
}