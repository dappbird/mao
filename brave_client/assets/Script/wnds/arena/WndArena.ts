import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_Consts } from "../../consts/Consts";
import { CDItem } from "../../data/excel/CDItem";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDArena } from "../../data/server/SDArena";
import { SDDrop } from "../../data/server/SDDrop";
import { SDMission } from "../../data/server/SDMission";
import { Arena, E_Arena } from "../../data/struct/Arena";
import { Mission } from "../../data/struct/Mission";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import RankTool from "../rank/RankTool";
import { WndCommonRankView } from "../rank/WndCommonRankView";
import { COMMON_RANK_BTN_TYPE } from "../rank/WndRank";
import { E_SHOP_TYPE, WndShop } from "../shop/WndShop";
import { WndShopConfirm } from "../shop/WndShopConfirm";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndArenaBattle } from "./WndArenaBattle";
import { WndArenaBuy } from "./WndArenaBuy";
import { WndArenaPetFight } from "./WndArenaPetFight";
import { WndArenaTool } from "./WndArenaTool";
import { WndBattleDataView } from "./WndBattleDataView";


/**
 * 竞技场
 */
export class WndArena extends PrefabUIWnd {
    /**选中可领取奖励事件 */
    private static readonly SEL_REWARD_EVENT_NAME = 'WndMission_SEL_REWARD_EVENT_NAME';

    public constructor() {
        super();
        this.fullScreen = true;
    }
    /**初始化 */
    public init(): void {
        this.fullScreen = true;
        this.loadUIPrefab('arena/arena')
    }



    protected initPrefabUI(node: cc.Node) {
        CommonTop2Layer.init(node);
        this.initDefaultView(node);
        AudioMgr.play('bgm3', null, true, E_Consts.MUSICGROUP);
        AudioMgr.stop('bg');
        this.initPreRewardList();
    }

    /**奖励预览 */
    private initPreRewardList() {
        {
            const bg = NodeUtils.getChildByName(this.prefabUINode, 'renwu_huodudi');
            const view = NodeUtils.getChildByName(bg, 'scroll_view_root');
            const viewItem = NodeUtils.getChildByName(bg, 'wupinkuang_01');
            let drop: SDDrop = null;

            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < drop.getDropCount()) {
                    typeID[0] = 1;
                    typeID[1] = idx;
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, idx: number, cell: cc.Node) => {
                cell.x = 0;
                cell.y = 0;
                ComItemNodeUtils.updateClientDrop(cell, drop, idx);
            };

            const ctrl = ScrollViewUtils.createCells(view, viewItem, getCellTypeID, updateCell, false,
                { rowColSize: 1, cellDx: 20, cellDy: 20, autoInMiddle: true });

            let lastConfig: CDMission = null;
            const updateReward = (data: CDMission, posNode: cc.Node) => {
                let wp = posNode.parent.convertToWorldSpaceAR(cc.v2(posNode.x, posNode.y));
                let lp = bg.parent.convertToNodeSpaceAR(wp);
                bg.active = true;
                bg.x = lp.x;
                bg.y = lp.y + 80;
                ITimer.clearAll(bg);
                ITimer.frameOnce(60, bg, () => {
                    bg.active = false;

                })
                const config = data;
                if (config === lastConfig) {
                    return;
                }
                lastConfig = config;

                if (drop) {
                    drop.destroy();
                }
                if (config) {
                    drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config.reward);
                    ctrl.resetCapacity(Math.min(3, drop.getDropCount()));
                    ctrl.updateAll();
                }
                else {
                    ctrl.resetCapacity(0);
                    ctrl.updateAll();
                }
            };
            IAsync.on(WndArena.SEL_REWARD_EVENT_NAME, bg, updateReward);
        }
    }

    /**初始化默认数据 */
    private initDefaultView(node) {
        /**标题 */
        {
            let lb = NodeUtils.getChildByName(node, 'titileBg').children[0].getComponent(cc.Label);
            lb.string = WndArenaTool.getTitleStr();
        }
        /**积分 and 排名 */
        {
            let myRank_rank = NodeUtils.getChildByName(node, 'myRank_rank');
            let updata = () => {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.jingji, 1, (snapshotList, selfIndex) => {
                    let rankDt = WndArenaTool.getMyRankAndJifenByType(0);
                    myRank_rank.children[0].getComponent(cc.Label).string = rankDt[0];
                    myRank_rank.children[1].getComponent(cc.Label).string = '' +
                        (selfIndex >= 0 && selfIndex != null ? (selfIndex + 1) : LanguageUtils.getV(482));
                    let myJifen_jifen = NodeUtils.getChildByName(node, 'myJifen_jifen');
                    let jifenDt = WndArenaTool.getMyRankAndJifenByType(1);
                    myJifen_jifen.children[0].getComponent(cc.Label).string = jifenDt[0];
                    myJifen_jifen.children[1].getComponent(cc.Label).string = '' + jifenDt[1];
                })


            }
            updata();
            IAsync.on(Arena.EVENT_ID, this, (Eid: number, b, c) => {
                if (Eid == E_Arena.ARENA_SCORE || Eid == E_Arena.RANK_INDEX) {
                    updata();
                }
            });
        }
        /**赛季时间 */
        {
            let saiji_bg = NodeUtils.getChildByName(node, 'saiji_bg');
            saiji_bg.children[0].getComponent(cc.Label).string = WndArenaTool.getSaijiTime();

        }

        /**按钮 */
        {
            /**排行 */
            {
                let arena_paihang = NodeUtils.getChildByName(node, 'arena_paihang');
                arena_paihang.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1606);
                Button.addDefaultListener(arena_paihang, () => {
                    WndCommonRankView.open(COMMON_RANK_BTN_TYPE.jingji);
                    //todo
                })
            }
            /**战斗数据 */
            {
                let arena_zhandousj = NodeUtils.getChildByName(node, 'arena_zhandousj');
                arena_zhandousj.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1607);
                Button.addDefaultListener(arena_zhandousj, () => {
                    WndBattleDataView.open();
                })
            }
            /**商店 */
            {
                let arena_shop = NodeUtils.getChildByName(node, 'arena_shop');
                arena_shop.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1604);
                Button.addDefaultListener(arena_shop, () => {
                    WndShop.open(E_SHOP_TYPE.ARENA);
                })
            }
            /**阵容 */
            {
                let arena_zhenr = NodeUtils.getChildByName(node, 'arena_zhenr');
                arena_zhenr.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1605);
                Button.addDefaultListener(arena_zhenr, () => {
                    WndArenaPetFight.open();
                })
            }

            /**补充卷轴*/
            {
                let refresh_root = NodeUtils.getChildByName(node, 'refresh_root');
                let add_btn = NodeUtils.getChildByName(refresh_root, 'add_btn');
                Button.addDefaultListener(add_btn, () => {
                    let buyData = WndArenaTool.getBuyJuanzhouUse();
                    WndArenaBuy.open(WndArenaTool.useItemID, buyData);
                    //todo
                })
            }

            /**刷新 */
            {
                let refresh_root = NodeUtils.getChildByName(node, 'refresh_root');
                let refreshBtn = refresh_root.children[0];
                let refreshLb = refreshBtn.children[0].getComponent(cc.Label);
                /**刷新按钮状态 */
                let key = LanguageUtils.getV(5200402);
                let sd = MyServer.sdPlayer;
                let updateState = () => {
                    /**倒计时 */
                    let countTime = SDArena.getRefreshCountDown(sd, ITimer.getServerTime());
                    if (countTime <= 0) {
                        refreshLb.string = key;
                        refreshBtn.gray = false;
                    } else {
                        refreshLb.string = TimerUtils.getTimeDesc(countTime, 2);
                        refreshBtn.gray = true;

                    }
                }
                /**刷新按钮 */
                ITimer.frameLoop(1, refreshBtn, updateState);
                updateState();
                Button.addDefaultListener(refreshBtn, () => {
                    if (refreshBtn.gray === true) {
                        return;
                    }
                    IAsync.on(Proto.reqArenaRefreshEnemy(), this, (code: number) => {
                        return true;
                    });
                })
                let buyLimit = refresh_root.children[1];
                let num_bg = buyLimit.children[2];
                /**卷轴ICON */
                Loader.loadDynamicSprite(num_bg.children[0], WndArenaTool.getJuanzhouIconPath());
                /**剩余购买标题 */
                buyLimit.children[0].getComponent(cc.Label).string = LanguageUtils.getV(1620);
                let updateJuanz = () => {
                    /**卷轴数量 */
                    num_bg.children[1].getComponent(cc.Label).string = '' + WndArenaTool.getJuanzhouNum();
                    /**剩余次数 */
                    buyLimit.children[1].getComponent(cc.Label).string = '' + WndArenaTool.getRemainTimes();
                }
                updateJuanz();
                IAsync.on(Arena.EVENT_ID, this, () => {
                    updateJuanz();
                });
            }
            //挑战进度
            {
                this.initProgressBar();
                //信息列表
            }
            {
                this.initPlayerList();
            }

            /**关闭 */
            {
                let btn_back = NodeUtils.getChildByName(node, 'btn_back');
                Button.addDefaultListener(btn_back, () => {
                    AudioMgr.stop('bgm3');
                    AudioMgr.play('bg', null, true, E_Consts.MUSICGROUP);
                    this.close();
                })
            }
        }
    }


    /**挑战玩家信息列表 */
    private initPlayerList() {
        let fightList = MyServer.sdPlayer.arena.getEnemyValues();
        fightList.sort((a, b) => {
            return b.arenaScore - a.arenaScore;
        })
        let scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        let viewItem = NodeUtils.getChildByName(this.prefabUINode, 'outter_view_item');
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < fightList.length) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, index: number, cell: cc.Node) => {
            let data = fightList[index];
            /**玩家信息(头像昵称啥的) */
            let info = data.snapshot.playerInfo;
            let headIcon = NodeUtils.getChildByName(cell, 'head_icon');
            let nick_name = NodeUtils.getChildByName(cell, 'nick_name');
            let jifen_bg = NodeUtils.getChildByName(cell, 'jifen_bg');
            let zhanli = NodeUtils.getChildByName(cell, 'zhanli');
            let challenge_btn = NodeUtils.getChildByName(cell, 'challenge_btn');
            if (!challenge_btn) {
                challenge_btn = NodeUtils.getChildByName(cell, 'guide_Arena_challenge_btn');
            }
            if (index == 0) {
                challenge_btn.name = 'guide_Arena_challenge_btn'
            }
            let isFree = WndArenaTool.isFreeChallege();
            challenge_btn.children[0].x = isFree ? 20 : 49;
            challenge_btn.children[1].active = isFree ? false : true;
            zhanli.children[1].getComponent(cc.Label).string = data.fightScore.toString();
            jifen_bg.children[1].getComponent(cc.Label).string = data.arenaScore.toString();
            challenge_btn.children[0].getComponent(cc.Label).string = LanguageUtils.getV((isFree ? 1618 : 372));
            nick_name.getComponent(cc.Label).string = info.nickname;
            Loader.loadDynamicSprite(headIcon, WndIconUtils.getPlayerHeadIconUrl(info.headIcon));
            Loader.loadDynamicSprite(challenge_btn.children[1], WndIconUtils.getItemIconUrl(WndArenaTool.useItemID));
            Button.addDefaultListener(challenge_btn, () => {
                let num = MyServer.sdPlayer.getItemNum(WndArenaTool.useItemID);
                if (num > 0 || isFree) {
                    WndArenaBattle.open(data.playerType, data.snapshot.playerId);
                } else if (num <= 0) {
                    SuspendTip.add('卷轴不足');
                }

            })
        };

        const ctrl = ScrollViewUtils.createCells(scrollRoot, viewItem, getCellTypeID, updateCell, true,
            { cellDy: 10, paddingLeftRatio: 1 });
        ctrl.resetCapacity(fightList.length);
        IAsync.on(Arena.EVENT_ID, this, () => {
            fightList = null;
            fightList = MyServer.sdPlayer.arena.getEnemyValues();
            ctrl.resetCapacity(fightList.length);
            ctrl.updateAll();
        });
    }

    /**
     * 进度条奖励
     */
    private initProgressBar() {
        let missionValueList = WndArenaTool.getMissionDt();
        let barBg = NodeUtils.getChildByName(this.prefabUINode, 'progress_bg')
        const bar = NodeUtils.getChildByName(barBg, 'progress_bar');
        let item = NodeUtils.getChildByName(barBg, 'item_prefab');
        let itemRoot = NodeUtils.getChildByName(barBg, 'itemRoot');
        let reward_num = NodeUtils.getChildByName(barBg, 'reward_num');
        let reward_root = NodeUtils.getChildByName(barBg, 'reward_root');
        const player = MyServer.sdPlayer;
        /**挑战奖励次数标题 */
        reward_root.getComponent(cc.Label).string = LanguageUtils.getV(1623);
        for (let i = 0; i < missionValueList.length; ++i) {
            let newRewardItem = NodeUtils.instantiate(item);
            let curMission: CDMission = missionValueList[i];
            let activity_count = NodeUtils.getChildByName(newRewardItem, 'activity_count')
            let taskValue_1_1 = curMission.taskValue_1_1;
            activity_count.getComponent(cc.Label).string = taskValue_1_1.toString();

            //按钮状态->更新图标
            {
                const icon_bg = NodeUtils.getChildByName(newRewardItem, 'icon_bg');
                const none = NodeUtils.getChildByName(icon_bg, 'none');
                const red = NodeUtils.getChildByName(icon_bg, 'red');
                const al = NodeUtils.getChildByName(icon_bg, 'al');
                Button.addDefaultListener(newRewardItem, () => {
                    const nowTime = ITimer.getServerTime();
                    const iscomp = SDMission.isMissionComplete(player, curMission.id, nowTime);
                    const isRewared = SDMission.isRewardGetted(player, curMission.id);
                    if (!iscomp) {
                        IAsync.dispatch(WndArena.SEL_REWARD_EVENT_NAME, curMission, newRewardItem);
                    } else if (!isRewared && iscomp) {
                        this.getReward(this, curMission.id);
                    }

                });
                if (i == missionValueList.length - 1) {
                    Loader.loadDynamicSprite(none, 'images/turntable/zhuanpan_bx_03')
                }

                const update = () => {
                    /**已挑战次数 */
                    const useTimes = WndArenaTool.curChallengeNum();
                    /**到达的目标次数 */
                    let nextRewardNum = WndArenaTool.getNextChallengeRewardNum();
                    const nowTime = ITimer.getServerTime();
                    const iscomp = SDMission.isMissionComplete(player, curMission.id, nowTime);
                    const isRewared = SDMission.isRewardGetted(player, curMission.id);
                    none.active = !isRewared;
                    red.active = iscomp && !isRewared;
                    al.active = isRewared;
                    /**当前挑战次数/下一次奖励挑战目标数 */
                    let text = '<color=' + '#00ff00' + '>' + StringUtils.getBigNumberShow(useTimes) +
                        '</c>' + '/' + StringUtils.getBigNumberShow(nextRewardNum);
                    reward_num.getComponent(cc.RichText).string = text;
                }
                update();
                IAsync.on(Mission.EVENT_ID, icon_bg, update);
            }
            newRewardItem.active = true;
            newRewardItem.parent = itemRoot;
            let width = barBg.width;
            let simplePos = width / missionValueList.length;
            newRewardItem.x = (i + 1) * simplePos;
        }
        //进度值
        {
            let updateBar = () => {
                /**已挑战次数 */
                const useNum = WndArenaTool.curChallengeNum();;
                if (missionValueList[missionValueList.length - 1].taskValue_1_1 < useNum) {
                    bar.width = bar.parent.width;
                    return;
                }
                for (let i = missionValueList.length - 1; i >= 0; i--) {
                    if (useNum >= missionValueList[i].taskValue_1_1) {
                        let r = 1;
                        if (i < missionValueList.length - 1) {
                            const rt = i + (useNum - missionValueList[i].taskValue_1_1) /
                                (missionValueList[i + 1].taskValue_1_1 - missionValueList[i].taskValue_1_1);
                            r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        }
                        bar.width = bar.parent.width * r;
                        break;
                    }
                    if (i == 0 && useNum < missionValueList[i].taskValue_1_1) {
                        let r = 1;
                        const rt = i + (useNum - missionValueList[i].taskValue_1_1) / missionValueList[i].taskValue_1_1;
                        r = MathUtils.clamp((r + rt) / missionValueList.length, 0, 1);
                        bar.width = bar.parent.width * r;
                    }

                }
            };
            updateBar();
            IAsync.on(Mission.EVENT_ID, bar, updateBar);
        }
    }

    /**
 * 获取奖励
 * @param missionID 
 */
    private getReward(node: cc.Node, missionID: number): void {
        IAsync.on(Proto.reqMissionGetReward(missionID), node, (code: number, drop: string) => {
            if (code > 0) {
                switch (code) {
                    case 1:
                        SuspendTip.add('不可重复领取奖励');
                        break;

                    case 2:
                        SuspendTip.add('任务未开启，领取奖励失败');
                        break;

                    case 3:
                        SuspendTip.add('任务未完成，领取奖励失败');
                        break;

                    default:
                        break;
                }
            }
            else if (code === 0) {
                //重新更新成长任务列表
                WndGetReward.open(drop);
            }
            return true;
        });
    }



}