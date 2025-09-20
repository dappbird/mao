
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewInOut } from "../../api/nodes/utils/ScrollViewInOut";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { CDMail } from "../../data/excel/CDMail";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { RewardScrollViewShow } from "../com/layers/RewardScrollViewShow";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndArenaTool } from "./WndArenaTool";

/**
 * 竞技场本服奖励
 */
export class WndServiceReward extends PrefabUIWnd {
    /**初始化 */
    public init(): void {
        this.loadUIPrefab('arena/serviceReward')
    }



    protected initPrefabUI(node: cc.Node) {
        this.initDefaultView(node);
    }

    /**初始化默认数据 */
    private initDefaultView(node) {
        /**标题 */
        {
            let lb = NodeUtils.getChildByName(node, 'title_bg').children[0].getComponent(cc.Label);
            let rankTitle = NodeUtils.getChildByName(node, 'title_bg').children[0].getComponent(cc.Label);
            let rewardTitle = NodeUtils.getChildByName(node, 'title_bg').children[0].getComponent(cc.Label);
            lb.string = LanguageUtils.getV(1609);
            rankTitle.string = LanguageUtils.getV(1610);
            rewardTitle.string = LanguageUtils.getV(541);
        }
        {
            this.initPlayerList();
        }

        /**关闭 */
        {
            let btn_back = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn_back, () => {
                this.close();
            })
        }
    }

    /**信息列表 */
    private initPlayerList() {
        let scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        const outterScrollView = scrollRoot.getComponentInChildren(cc.ScrollView);
        let viewItem = NodeUtils.getChildByName(this.prefabUINode, 'outter_view_item');
        const rewardItem = NodeUtils.getChildByName(this.prefabUINode, 'wupinkuang_01');
        rewardItem.active = false;
        let arenaRewardData = WndArenaTool.getArenaRewardData();
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx < arenaRewardData.length) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };
        const updateCell = (type: number, index: number, cell: cc.Node, idx: number) => {
            //设置内外
            const innerScrollView = cell.getComponentInChildren(cc.ScrollView);
            ScrollViewInOut.setOuterScrollView(innerScrollView, outterScrollView);
            let rankNum_root = cell.getChildByName('rankNum_root');
            let rankIcon = rankNum_root.children[0];
            let rankNum = rankNum_root.children[1];
            let curRankDt = arenaRewardData[idx];
            let rankLb = rankNum.getComponent(cc.Label);
            //图标
            rankIcon.active = idx <= 2;
            rankNum.active = idx > 2;
            if (idx <= 2) {
                Loader.loadDynamicSprite(rankIcon, 'images/arena/arena_icon_0' + (idx + 1));
            } else {
                let up = curRankDt.rankUp;
                let low = curRankDt.rankLow;
                if (up === -1) {
                    rankLb.string = (low + 1) + '名以后';
                }
                else if (up === low) {
                    rankLb.string = '第' + (low + 1) + '名';
                }
                else {
                    rankLb.string = '第' + (low + 1) + '-' + (up + 1) + '名';
                }
            }

            const mailConfig = CDMail.getData(curRankDt.mailid);
            if (mailConfig) {
                RewardScrollViewShow.init(mailConfig.drop, cell, rewardItem, null, viewConfig);
            }
        };
        //奖励
        const viewConfig: ScrollViewConfiguration = { rowColSize: 1, cellDx: 10, autoInMiddle: true };
        const ctrl = ScrollViewUtils.createCells(scrollRoot, viewItem, getCellTypeID, updateCell, true,
            { rowColSize: 1, cellDx: 5, cellDy: 10, paddingLeftRatio: 1 });
        ctrl.resetCapacity(arenaRewardData.length);
    }



}