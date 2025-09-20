
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { SDTrainTower } from "../../data/server/SDTrialTower";
import { PlayerSnapshot } from "../../data/struct/PlayerSnapshot";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import headItem from "../setting/headItem";
import { WndChatPlayerInfoDetail } from "./WndChatPlayerInfoDetail";

/**聊天 玩家简易信息 */
export class WndChatPlayerInfo extends PrefabUIWnd {
    /**玩家信息 */
    PlayerSnapshot: PlayerSnapshot;



    /**初始化 */
    public init(info: PlayerSnapshot): void {
        this.PlayerSnapshot = info;
        this.loadUIPrefab('chat/chat_playerInfo');

    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        let playerDetail = this.PlayerSnapshot.playerInfo;
        NodeUtils.touchNodesOutside([node], this);
        {
            let head = NodeUtils.getChildByName(node, 'headItem')
            const src = head.getComponent(headItem);
            //初始化头像属性
            src.initAttr(playerDetail.headIcon);
        }

        {
            let search_btn = NodeUtils.getChildByName(node, 'search_btn');
            Button.addDefaultListener(search_btn, () => {
                WndChatPlayerInfoDetail.open(this.PlayerSnapshot);
            })
        }
        {

            let title = NodeUtils.getChildByName(node, 'title');
            title.getComponent(cc.Label).string = LanguageUtils.getV(2106);

            let zhanli_num = NodeUtils.getChildByName(node, 'zhanli_num');
            zhanli_num.getComponent(cc.Label).string = '' + playerDetail.fightScore;

            let name_t = NodeUtils.getChildByName(node, 'name_t');
            name_t.getComponent(cc.Label).string = LanguageUtils.getV(2107);

            let name_str = NodeUtils.getChildByName(node, 'name_str');
            name_str.getComponent(cc.Label).string = playerDetail.nickname;

            let lv_t = NodeUtils.getChildByName(node, 'lv_t');
            lv_t.getComponent(cc.Label).string = LanguageUtils.getV(2121);

            let lv_str = NodeUtils.getChildByName(node, 'lv_str');
            lv_str.getComponent(cc.Label).string = '' + playerDetail.level;
        }
        {
            let scroll_view_root = NodeUtils.getChildByName(node, 'scroll_view_root');
            let item = NodeUtils.getChildByName(node, 'liaotian_xinxi_b');
            let idList: number[] = [2108, 2109, 2110];
            //生成列表
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < idList.length) {
                    typeID[0] = 0;
                    typeID[1] = idList[idx];
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, idx: number, cell: cc.Node, index: number) => {
                let title = NodeUtils.getChildByName(cell, 'title');
                let num = NodeUtils.getChildByName(cell, 'num');
                title.getComponent(cc.Label).string = LanguageUtils.getV(idx);
                switch (index) {
                    case 0: {
                        let info = this.PlayerSnapshot.trialTower;
                        let curStageIdx = SDTrainTower.getStageIndex(info.stageId);
                        num.getComponent(cc.Label).string = curStageIdx + '';
                        break;
                    }
                    case 1: {
                        let info = this.PlayerSnapshot.worldBoss
                        num.getComponent(cc.Label).string = info.maxRankIndex > 0 ?
                            info.maxRankIndex + '' : LanguageUtils.getV(5200801);
                        break;
                    }
                    case 2: {
                        let info = this.PlayerSnapshot.arena
                        num.getComponent(cc.Label).string = info.rankIndex > 0 ?
                            info.rankIndex + '' : LanguageUtils.getV(5200801);
                        break;
                    }

                }
            };
            const innerViewConfig: ScrollViewConfiguration = { rowColSize: 1, cellDy: 4 };
            const ctrl = ScrollViewUtils.createCells(scroll_view_root, item, getCellTypeID, updateCell, undefined, innerViewConfig);
            ctrl.resetCapacity(idList.length);
        }

    }
}