import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewCellCtrl, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { MyServer } from "../../data/MyServer";
import { SDTrainTower } from "../../data/server/SDTrialTower";
import { TrialTowerSnapshotClient } from "../../data/struct/TrialTowerSnapshotClient";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";


/**
 * 试练塔-排行榜
 */
export class WndTrialRank extends PrefabUIWnd {
    /**每页显示数量 */
    private static readonly NO_DATA_EVENT = 'WndTrialRank_NO_DATA_EVENT';
    /**每页显示数量 */
    private static readonly PAGE_CAPACITY = 20;

    /**想要数据的 */
    private wantPageIndex = 0;
    /**已加载到数据的 */
    private showPageIndex = 0;
    /**滚动控制器 */
    private scrollViewCellCtrl: ScrollViewCellCtrl = null;
    /**排行榜数据 */
    private rankList: TrialTowerSnapshotClient[] = [];

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('trial_tower/trial_rank');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);

        // title
        let title = cc.find('ditu_biaoti/title', node);
        title.getComponent(cc.Label).string = LanguageUtils.getV(480);

        this.initScrollView();
        this.initPage();
    }

    /**
     * 初始化scrollview
     */
    private initScrollView(): void {
        const scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        const cell = NodeUtils.getChildByName(this.prefabUINode, 'cell');

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            const index = idx + this.showPageIndex * WndTrialRank.PAGE_CAPACITY;
            if (index >= 0 && index < this.rankList.length) {
                typeID[0] = 1;
                typeID[1] = index;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, idx: number, cell: cc.Node) => {
            const list = this.rankList;
            const data = list[idx];
            this.updateCell(cell, idx, data.player.playerInfo.nickname, data.stageIndex);
        }

        this.scrollViewCellCtrl = ScrollViewUtils.createCells(
            scrollRoot,
            cell,
            getCellTypeID,
            updateCell,
            true,
            { rowColSize: 1, cellDy: 0, paddingTop: 0, paddingDown: 0 }
        );
    }


    /**
     * 初始化页面
     */
    private initPage(): void {
        const page = NodeUtils.getChildByName(this.prefabUINode, 'page');
        const idx = page.getChildByName('idx').getComponent(cc.Label)

        const showPage = (num: number = 0, fromLast = false) => {
            this.wantPageIndex += num;
            idx.string = (this.wantPageIndex + 1) + '';
            if (-1 === num) {
                this.showPageIndex = this.wantPageIndex;
                if (!fromLast) {
                    const size = Math.min(WndTrialRank.PAGE_CAPACITY, this.rankList.length - (this.wantPageIndex) * WndTrialRank.PAGE_CAPACITY);
                    this.scrollViewCellCtrl.resetCapacity(size);
                    this.scrollViewCellCtrl.updateAll();
                }
            }
            else if (1 === num) {
                const idx = (this.wantPageIndex + 1) * WndTrialRank.PAGE_CAPACITY - 1;
                if (this.rankList[idx]) {
                    this.showPageIndex = this.wantPageIndex;
                }
                else {
                    this.onRank(false);
                }
            }
            else {
                this.onRank(true);
            }
        };
        showPage();

        IAsync.on(WndTrialRank.NO_DATA_EVENT, this, () => {
            if (this.wantPageIndex > 0) {
                SuspendTip.add('已到最后一页');
                showPage(-1, true);
            }
        });

        //前一页
        {
            const leftBtn = page.getChildByName('left_btn');
            Button.addDefaultListener(leftBtn, () => {
                if (this.wantPageIndex > 0) {
                    showPage(-1);
                }
            });
        }

        //后一页
        {
            const rightBtn = page.getChildByName('right_btn');
            Button.addDefaultListener(rightBtn, () => {
                if (this.wantPageIndex < 4) {
                    showPage(1);
                }
            });
        }
    }


    /**
     * 更新显示节点
     * @param cell 
     * @param idx 
     * @param nickName 
     * @param stageIdx 
     */
    private updateCell(cell: cc.Node, idx: number, nickName: string, stageIdx: number) {
        const id = cc.find('four/id', cell)
        if (idx >= 0) {
            cell.getChildByName('one').active = idx === 0;
            cell.getChildByName('two').active = idx === 1;
            cell.getChildByName('three').active = idx === 2;
            cell.getChildByName('four').active = idx >= 3;
            id.getComponent(cc.Label).string = (idx + 1) + '';
        }
        else {
            id.getComponent(cc.Label).string = LanguageUtils.getV(482);
        }

        const name = cell.getChildByName('name');
        name.getComponent(cc.Label).string = nickName;

        const stage = cell.getChildByName('stage');
        stage.getComponent(cc.Label).string = (stageIdx + 1) + LanguageUtils.getV(481);
    }

    /**
     * 刷新自己的排名
     * @param selfIndex 
     */
    private refreshSelf(selfIndex: number = -1): void {
        const cell = cc.instantiate(this.prefabUINode.getChildByName("cell"));
        cell.active = true;
        this.prefabUINode.addChild(cell);
        this.updateCell(cell, selfIndex, MyServer.sdPlayer.playerInfo.nickname, SDTrainTower.getStageIndex(MyServer.sdPlayer.trialTower.stageId));

        const self_info = this.prefabUINode.getChildByName("self_info");
        cell.setPosition(self_info.getPosition());
    }


    /**
     * 获取排行榜数据
     * @param isSelf 
     */
    private onRank(isSelf: boolean): void {
        const pageIndex = this.wantPageIndex;
        const startIdx = pageIndex * WndTrialRank.PAGE_CAPACITY;
        const endIdx = startIdx + WndTrialRank.PAGE_CAPACITY - 1;

        IAsync.on(
            Proto.reqTrialTowerRank(startIdx, endIdx, isSelf),
            this,
            (code: number, selfIndex: number, list: TrialTowerSnapshotClient[], startIndex: number, endIndex: number) => {
                if (0 === code) {
                    for (let i = 0, len = list.length; i < len; i++) {
                        this.rankList[startIndex + i] = list[i];
                    }

                    if (pageIndex === this.wantPageIndex) {
                        this.showPageIndex = pageIndex;
                        const size = Math.min(WndTrialRank.PAGE_CAPACITY, this.rankList.length - startIndex);
                        if (size > 0) {
                            this.scrollViewCellCtrl.resetCapacity(size);
                            this.scrollViewCellCtrl.updateAll();
                        }
                        else {
                            //本页无数据
                            IAsync.dispatch(WndTrialRank.NO_DATA_EVENT);
                        }

                        if (isSelf) {
                            this.refreshSelf(selfIndex);
                        }
                    }
                }
                else {
                    SuspendTip.add('加载不到排行榜数据');
                }
                return true;
            }
        );
    }
}