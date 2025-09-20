import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { ScrollViewInOut } from "../../api/nodes/utils/ScrollViewInOut";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDMail } from "../../data/excel/CDMail";
import { CDRankBossReward } from "../../data/excel/CDRankBossReward";
import { MyServer } from "../../data/MyServer";
import { E_Proto } from "../../proto/E_Proto";
import { ProtoUtils } from "../../proto/ProtoUtils";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { RewardScrollViewShow } from "../com/layers/RewardScrollViewShow";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WorldBossRankData } from "./WorldBossRankData";

/**
 * 世界boss-排行榜界面
 */
export class WndWorldBossRank extends PrefabUIWnd {
    /**切换标签事件 */
    private static readonly TAB_EVENT_NAME = 'WndWorldBossRank_TAB_EVENT_NAME';
    /**奖励界面初始化完毕 */
    protected rewardInited = false;


    public init(): void {
        this.fullScreen = true;
        NodeUtils.addDefaultWidget(this);
        WorldBossRankData.clearData(true);
        this.loadUIPrefab('boss/boss_reward');
    }

    protected initPrefabUI(node: cc.Node): void {

        CommonTop2Layer.init(node);

        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        //前三名
        {
            const bg = NodeUtils.getChildByName(node, 'rank_top_3');
            const update = () => {
                const chs = bg.children;
                for (let i = 0; i < chs.length; i++) {
                    const boss = chs[i];
                    const data = WorldBossRankData.rankData.get(i);

                    const icon = NodeUtils.getChildByName(boss, 'player_icon');
                    const word_name = NodeUtils.getChildByName(boss, 'word_name').getComponent(cc.Label);
                    const score = NodeUtils.getChildByName(boss, 'fight_score').getComponent(cc.Label);

                    if (data) {
                        icon.active = true;
                        Loader.loadDynamicSprite(icon, WndIconUtils.getPlayerHeadIconUrl(data.player.playerInfo.headIcon));
                        word_name.string = data.player.playerInfo.nickname;
                        score.string = StringUtils.getBigNumberShow(data.maxScore);
                    }
                    else {
                        icon.active = false;
                        word_name.string = '';
                        score.string = '0';
                    }
                }
            };
            update();
            IAsync.on(WorldBossRankData.DATA_UPDATE_EVENT_NAME, bg, update);
        }

        {
            this.initRank();
            {
                const node = NodeUtils.getChildByName(this.prefabUINode, 'reward_view');
                node.active = false;
            }

            const f1 = NodeUtils.getChildByName(node, 'btn_fight_rank');
            const f2 = NodeUtils.getChildByName(node, 'btn_fight_rank_2');
            const r1 = NodeUtils.getChildByName(node, 'btn_rank_reward');
            const r2 = NodeUtils.getChildByName(node, 'btn_rank_reward_2');

            IAsync.on(WndWorldBossRank.TAB_EVENT_NAME, node, (idx: number) => {
                f1.active = r1.active = idx === 1;
                f2.active = r2.active = idx === 2;
            });

            Button.addDefaultListener(f2, () => {
                IAsync.dispatch(WndWorldBossRank.TAB_EVENT_NAME, 1);
            }, cc.Button.Transition.COLOR);

            Button.addDefaultListener(r1, () => {
                if (!this.rewardInited) {
                    this.initReward();
                }
                IAsync.dispatch(WndWorldBossRank.TAB_EVENT_NAME, 2);
            }, cc.Button.Transition.COLOR);

            IAsync.dispatch(WndWorldBossRank.TAB_EVENT_NAME, 1);
        }


    }


    /**
     * 排行榜
     */
    protected initRank(): void {
        const node = NodeUtils.getChildByName(this.prefabUINode, 'rank_view');
        IAsync.on(WndWorldBossRank.TAB_EVENT_NAME, node, (idx: number) => {
            node.active = idx === 1;
        });

        const pageView = node.getComponentInChildren(cc.PageView);

        //自己
        {
            const selfBg = NodeUtils.getChildByName(node, 'self_rank_index');
            const word_index = NodeUtils.getChildByName(selfBg, 'word_index').getComponent(cc.Label);
            const word_name = NodeUtils.getChildByName(selfBg, 'word_name').getComponent(cc.Label);
            const word_score = NodeUtils.getChildByName(selfBg, 'word_score').getComponent(cc.Label);
            const update = () => {
                word_index.string = WorldBossRankData.selfIndex >= 0 && WorldBossRankData.selfIndex != null ? ('第' + (WorldBossRankData.selfIndex + 1) + '名') : '未上榜';
                word_name.string = MyServer.sdPlayer.playerInfo.nickname;
                word_score.string = StringUtils.getBigNumberShow(MyServer.sdPlayer.worldBoss.maxScore);
            };
            update();
            IAsync.on(WorldBossRankData.DATA_UPDATE_EVENT_NAME, selfBg, update);
        }

        const delCount = 3;
        let ctrl: PageViewCtrl = null;

        //标签页
        let updateCtrl: Function = null;
        {
            const page_ctrl = NodeUtils.getChildByName(node, 'page_ctrl');
            const page = page_ctrl.children[0].getComponent(cc.Label);
            const left = page_ctrl.children[1];
            const right = page_ctrl.children[2];
            const scrollTime = 1;

            let retryCount = 0;
            let retryIndex = -1;

            updateCtrl = () => {
                const pageIdx = pageView.getCurrentPageIndex();
                const pageCount = pageView.getPages().length;
                page.string = (pageIdx + 1) + '/' + (pageCount <= 0 ? 1 : pageCount);
                left.gray = pageIdx <= 0;
                right.gray = pageIdx >= pageCount - 1;

                if (ProtoUtils.isInReqing(E_Proto.WorldBossRank)) {
                    return;
                }

                const startIndex = delCount + pageIdx * ctrl.pageCapacity;
                const endIndex = Math.min(WorldBossRankData.rankCount - 1, startIndex + ctrl.pageCapacity * 3 - 1);
                const data = WorldBossRankData.rankData.get(endIndex);
                if (data) {
                    return;
                }

                //请求数据
                if (retryIndex !== pageIdx) {
                    retryCount = 0;
                    retryIndex = pageIdx;
                }

                if (retryCount >= 5) {
                    SuspendTip.add('排行信息载入失败');
                    return;
                }

                WorldBossRankData.reqRank(startIndex, endIndex, true, true, (success: boolean) => {
                    if (success) {
                        retryCount = 0;
                    }
                    else {
                        retryCount++;
                    }
                });
            };
            ITimer.frameLoop(1, page_ctrl, updateCtrl);

            Button.addDefaultListener(left, () => {
                const idx = pageView.getCurrentPageIndex() - 1;
                if (idx >= 0) {
                    pageView.scrollToPage(idx, scrollTime);
                }
            });

            Button.addDefaultListener(right, () => {
                const idx = pageView.getCurrentPageIndex() + 1;
                if (idx < pageView.getPages().length) {
                    pageView.scrollToPage(idx, scrollTime);
                }
            });
        }

        //翻页列表
        {
            const prefab = NodeUtils.getChildByName(node, 'rank_item');
            //开始创建列表
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < WorldBossRankData.rankCount - delCount) {
                    typeID[0] = 0;
                    typeID[1] = idx + delCount;
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, id: number, cell: cc.Node) => {
                const data = WorldBossRankData.rankData.get(id);
                if (!data) {
                    return;
                }

                const word_index = NodeUtils.getChildByName(cell, 'index_word').getComponent(cc.Label);
                const word_name = NodeUtils.getChildByName(cell, 'name_word').getComponent(cc.Label);
                const word_score = NodeUtils.getChildByName(cell, 'score_word').getComponent(cc.Label);
                word_index.string = '' + (id + 1);
                word_name.string = data.player.playerInfo.nickname;

                //只定位一次
                const widget = word_score.node.getComponent(cc.Widget);
                if (widget && widget.enabled) {
                    word_score.string = '0';
                    NodeUtils.updateAlignment(word_score.node);
                    widget.enabled = false;
                }
                word_score.string = StringUtils.getBigNumberShow(data.maxScore);
            };

            //每页数量
            ctrl = PageViewUtils.createCells(
                node,
                prefab,
                getCellTypeID,
                updateCell,
                {
                    pageColCount: 1,
                    cellDy: 10,
                    paddingLeftRatio: 1
                }
            );

            //更新总量
            ctrl.resetCapacity(WorldBossRankData.rankCount - delCount);
            updateCtrl();
            IAsync.on(WorldBossRankData.DATA_UPDATE_EVENT_NAME, node, () => {
                ctrl.resetCapacity(WorldBossRankData.rankCount - delCount);
                ctrl.updateAll();
                updateCtrl();
            });
        }
    }


    /**
     * 奖励
     */
    protected initReward(): void {
        this.rewardInited = true;
        const node = NodeUtils.getChildByName(this.prefabUINode, 'reward_view');
        IAsync.on(WndWorldBossRank.TAB_EVENT_NAME, node, (idx: number) => {
            node.active = idx === 2;
        });

        const outterScrollView = node.getComponentInChildren(cc.ScrollView);
        const vs = CDRankBossReward.datas.getValues();
        const prefab = NodeUtils.getChildByName(node, 'reward_item');
        const itemPrefab = NodeUtils.getChildByName(node, 'item_prefab');
        itemPrefab.active = false;

        const getCellTypeIDOut = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < vs.length) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCellOut = (type: number, id: number, cellOut: cc.Node) => {
            //设置内外
            const innerScrollView = cellOut.getComponentInChildren(cc.ScrollView);
            ScrollViewInOut.setOuterScrollView(innerScrollView, outterScrollView);

            const config = vs[id];
            if (!config) {
                return;
            }

            const word = NodeUtils.getChildByName(cellOut, 'index_word').getComponent(cc.Label);
            if (config.rankUp === -1) {
                word.string = (config.rankLow + 1) + '名以后';
            }
            else if (config.rankUp === config.rankLow) {
                word.string = '第' + (config.rankLow + 1) + '名';
            }
            else {
                word.string = '第' + (config.rankLow + 1) + '-' + (config.rankUp + 1) + '名';
            }

            //奖励
            const mailConfig = CDMail.getData(config.mailid);
            if (mailConfig) {
                RewardScrollViewShow.init(mailConfig.drop, cellOut, itemPrefab, null, viewConfig);
            }
        };

        const viewConfig: ScrollViewConfiguration = { rowColSize: -1, cellDx: 20, paddingTopRatio: 1, autoInMiddle: true };
        const ctrlOut = ScrollViewUtils.createCells(node, prefab, getCellTypeIDOut, updateCellOut, true, { rowColSize: 1, cellDx: 10, cellDy: 20, paddingLeftRatio: 1 });
        ctrlOut.resetCapacity(vs.length);
    }
}