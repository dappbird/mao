import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { SDRank } from "../../data/server/SDRank";
import { RankComSnapshotClient } from "../../data/struct/RankComSnapshotClient";
import { TrialTowerSnapshotClient } from "../../data/struct/TrialTowerSnapshotClient";
import { WorldBossSnapshotClient } from "../../data/struct/WorldBossSnapshotClient";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import RankTool from "./RankTool";
import { WndCommonRankView } from "./WndCommonRankView";

/**排行类型 */
export enum COMMON_RANK_BTN_TYPE {
    /**战力 */
    zhanli,
    /**世界boss */
    shijieboss,
    /**试炼塔 */
    shilianta,
    /**主线关卡 */
    zhuxian,
    /**竞技场 */
    jingji,
    /**数量 */
    count,
}

/**
 * 排行榜
 */
export class WndRank extends PrefabUIWnd {
    /**标签切换事件 */
    protected tabBtnEventName = '';
    /**页面 */
    protected scrollViews: cc.Node[] = [];
    public init(): void {
        // this.fullScreen = true;
        this.loadUIPrefab('rank/rank');
    }

    protected initPrefabUI(node: cc.Node): void {
        //标题
        {
            const bg = NodeUtils.getChildByName(node, 'title_bg');
            const title = bg.children[0].getComponent(cc.Label);
            title.string = LanguageUtils.getV(480);

            //返回按钮
            {
                const btn = NodeUtils.getChildByName(node, 'btn_back');
                Button.addDefaultListener(btn, () => {
                    this.close();
                });
            }

            //提示按钮
            {
                const btn = NodeUtils.getChildByName(node, 'btn_tip');
                Button.addDefaultListener(btn, () => {
                    SuspendTip.add('功能暂未开放，敬请期待');
                });
            }
        }
        //列表
        {
            let scrollRoot = NodeUtils.getChildByName(node, 'scroll_view_root');
            let item = NodeUtils.getChildByName(node, 'rankItem');
            let idlist: number[] = [COMMON_RANK_BTN_TYPE.zhanli, COMMON_RANK_BTN_TYPE.shijieboss, COMMON_RANK_BTN_TYPE.shilianta, COMMON_RANK_BTN_TYPE.zhuxian, COMMON_RANK_BTN_TYPE.jingji];
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < idlist.length) {
                    typeID[0] = 1;
                    typeID[1] = idlist[idx];
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };
            const updateCell = (type: number, index: number, cell: cc.Node) => {
                Loader.loadDynamicSprite(cell, 'images/rank/rankBg/' + index);
                let name_lb = NodeUtils.getChildByName(cell, 'name_lb');
                let info_lb = NodeUtils.getChildByName(cell, 'info_num');
                let headItem = NodeUtils.getChildByName(cell, 'headItem');
                this.setdataInfo(cell, index, name_lb, info_lb, headItem);
                this.setClick(cell, index);

            };

            const ctrl = ScrollViewUtils.createCells(scrollRoot, item, getCellTypeID, updateCell, true,
                { rowColSize: 1, cellDy: 5, paddingLeftRatio: 1 });
            ctrl.resetCapacity(idlist.length);
        }
    }

    //点击
    private setClick(cell: cc.Node, index: COMMON_RANK_BTN_TYPE): void {
        Button.addDefaultListener(cell, () => {
            WndCommonRankView.open(index);
        })
    }

    /**填充item数据*/
    private setdataInfo(cell: cc.Node, index: number, name_lb: cc.Node, info_lb: cc.Node, headItem: cc.Node): void {
        /**填充列表数据 */
        let fullItemInfo = (nick_name: string, score: string, headId: number) => {
            name_lb.getComponent(cc.Label).string = nick_name;
            info_lb.getComponent(cc.Label).string = score;
            headItem.getComponent('headItem').initAttr(headId);
        }

        switch (index) {
            case COMMON_RANK_BTN_TYPE.zhuxian: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.zhuxian, 1, (rankPlayerList: any, selfIndex: number) => {
                    let nick_name = rankPlayerList.length > 0 ? rankPlayerList[0].player.playerInfo.nickname : '无名';
                    let stage = rankPlayerList.length > 0 ? rankPlayerList[0].score : '空';
                    let headId = rankPlayerList.length > 0 ? rankPlayerList[0].player.playerInfo.headIcon : 0;
                    let scoreStr = LanguageUtils.getV(1512) + StringUtils.getBigNumberShow(stage);
                    fullItemInfo(nick_name, scoreStr, headId);
                })
                break;
            }
            case COMMON_RANK_BTN_TYPE.jingji: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.jingji, 1, (rankPlayer: any, selfIndex: number) => {
                    let nick_name = rankPlayer.length > 0 ? rankPlayer[0].snapshot.playerInfo.nickname : '无名';
                    let arenaScore = rankPlayer.length > 0 ? rankPlayer[0].arenaScore : '空';
                    let headId = rankPlayer.length > 0 ? rankPlayer[0].snapshot.playerInfo.headIcon : 0;
                    let scoreStr = LanguageUtils.getV(1515) + StringUtils.getBigNumberShow(arenaScore);
                    fullItemInfo(nick_name, scoreStr, headId);
                })
                break;
            }
            case COMMON_RANK_BTN_TYPE.shijieboss: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.shijieboss, 1, (list: any, selfIndex: number) => {
                    let nick_name = list.length > 0 ? list[0].player.playerInfo.nickname : '无名';
                    let stage = list.length > 0 ? list[0].maxScore : '空';
                    let headId = list.length > 0 ? list[0].player.playerInfo.headIcon : 0;
                    let scoreStr = LanguageUtils.getV(1513) + StringUtils.getBigNumberShow(stage);
                    fullItemInfo(nick_name, scoreStr, headId);
                })
                break;
            }
            case COMMON_RANK_BTN_TYPE.zhanli: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.zhanli, 1, (list: any, selfIndex: number) => {
                    let nick_name = list.length > 0 ? list[0].player.playerInfo.nickname : '无名';
                    let stage = list.length > 0 ? list[0].score : '空';
                    let headId = list.length > 0 ? list[0].player.playerInfo.headIcon : 0;
                    let scoreStr = LanguageUtils.getV(1511) + StringUtils.getBigNumberShow(stage);
                    fullItemInfo(nick_name, scoreStr, headId);
                })
                break;
            }
            case COMMON_RANK_BTN_TYPE.shilianta: {
                RankTool.getRankDataByType(COMMON_RANK_BTN_TYPE.shilianta, 1, (list: any, selfIndex: number) => {
                    let nick_name = list.length > 0 ? list[0].player.playerInfo.nickname : '无名';
                    let stage = list.length > 0 ? list[0].stageIndex : '空';
                    let headId = list.length > 0 ? list[0].player.playerInfo.headIcon : 0;
                    let scoreStr = LanguageUtils.getV(1514) + StringUtils.getBigNumberShow(stage);
                    fullItemInfo(nick_name, scoreStr, headId);
                })
                break;
            }
        }
    }
}

