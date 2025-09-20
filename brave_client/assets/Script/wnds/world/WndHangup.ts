import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { CDStage } from "../../data/excel/CDStage";
import { CDStageMainChapter } from "../../data/excel/CDStageMainChapter";
import { CEStage } from "../../data/excel_extend/CEStage";
import { MyServer } from "../../data/MyServer";
import { SDStage } from "../../data/server/SDStage";
import { E_GameStage, GameStage } from "../../data/struct/GameStage";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndRuleTips } from "../com/WndRuleTips";


/**
 * 挂机选择界面
 */
export class WndHangup extends PrefabUIWnd {

    /**选中关卡事件 */
    private static readonly SELECT_HANGUP_POINT_EVENT = 'WndHangup_Event_Select_Point';

    /**选中的章节 */
    protected selectedChapter = -1;
    /**翻页控制组件 */
    protected pageViewCtrl: PageViewCtrl = null;
    /**选中的关卡 */
    protected selectPointConfig: CDStage = null;

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('main/hangup');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node.children[0]], this);

        //标题
        {
            const word = NodeUtils.getChildByName(node, 'wnd_title').children[0].getComponent(cc.Label);
            word.string = LanguageUtils.getV(310);
        }

        //提示
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                WndRuleTips.open(LanguageUtils.getV(700015));
            });
        }

        //选择
        {
            const btn = NodeUtils.getChildByName(node, 'btn_select');
            Button.addDefaultListener(btn, () => {
                this.selectMainChapter();
            });
            IAsync.on(WndHangup.SELECT_HANGUP_POINT_EVENT, btn, () => {
                btn.gray = !this.selectPointConfig || !SDStage.isCanHangeup(MyServer.sdPlayer, this.selectPointConfig.id);
            });
        }

        this.initDifficultyBtns();

        //gun
    }


    /**
     * 难度选择按钮
     */
    protected initDifficultyBtns(): void {
        const node = NodeUtils.getChildByName(this.prefabUINode, 'difficulty_bg');
        const prefab = NodeUtils.getChildByName(node, 'btn');
        const parent = NodeUtils.getChildByName(node, 'btns');
        const vs = CDStageMainChapter.datas.getValues();

        prefab.active = false;

        const stageId = MyServer.sdPlayer.battleStage.battleStageId;
        const config = CDStage.getData(stageId);
        const mainChapterConfig = CDStageMainChapter.getData(config.chapter);

        for (let i = 0, len = vs.length; i < len; i++) {
            const config = vs[i];
            const btn = NodeUtils.instantiate(prefab);
            btn.parent = parent;
            //图标和难度
            {
                Loader.loadDynamicSprite(btn, 'images/ditu/' + config.icon);
                btn.name = config.icon;
                btn.children[0].getComponent(cc.Label).string = LanguageUtils.getV(config.name);
            }

            const click = () => {
                this.setBtnHighLight(btn, parent, i);
                this.selectDifficulty(config);
            };

            Button.addDefaultListener(btn, click);
            if (config === mainChapterConfig) {
                click();
            }
        }

        //默认到当前页面
        {
            const idx = SDStage.getMainStagePageIndex(MyServer.sdPlayer);
            this.pageViewCtrl.pageView.scrollToPage(idx, 0.001);
        }
    }


    /**
     * 设置按钮高亮
     * @param clickNode 
     * @param parent 
     */
    private setBtnHighLight(clickNode: cc.Node, parent: cc.Node, clickIdx: number): void {
        let root = 'images/ditu/';
        let path = root + clickNode.name.substring(0, clickNode.name.length - 2) + '02';
        Loader.loadDynamicSprite(clickNode, path);
        let btns = parent.children;
        for (let i = 0; i < btns.length; ++i) {
            if (clickIdx !== i) {
                let strsub = btns[i].name.substring(0, btns[i].name.length - 2);
                let newName = strsub + '01';
                Loader.loadDynamicSprite(btns[i], root + newName);
            }
        }
    }


    /**初始化滚动列表 */
    protected initPageView(chapter: number): void {
        const bgNode = NodeUtils.getChildByName(this.prefabUINode, 'chapter_bg');
        const selPoint = NodeUtils.getChildByName(bgNode, 'sel_point');
        const listNode = NodeUtils.getChildByName(bgNode, 'list');
        const prefab = NodeUtils.getChildByName(listNode, 'page_cell');
        const chapterMap = CEStage.chapterStage.get(chapter);
        const pageIndexs = chapterMap.getKeys();
        const pageList = chapterMap.getValues();

        //左右翻页按钮
        if (this.selectedChapter === -1) {
            const btn_prev = NodeUtils.getChildByName(bgNode, 'btn_prev');
            const btn_next = NodeUtils.getChildByName(bgNode, 'btn_next');
            PageViewUtils.setCtrl(bgNode, btn_prev, btn_next);
        }
        this.selectedChapter = chapter;
        selPoint.active = false;

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < pageList.length) {
                typeID[0] = 1;
                typeID[1] = pageIndexs[idx];
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, page: number, cell: cc.Node) => {
            const info = cell as any;
            info.chapter = this.selectedChapter;
            info.page = page;

            // const url = 'prefabs/main/hangups/chapter_1_1';
            const url = 'prefabs/main/hangups/chapter_1_' + page;    //' + this.selectedChapter + '
            Loader.loadRes(url, cc.Prefab, (_, assets: cc.Prefab) => {
                if (info.chapter !== this.selectedChapter || info.page !== page) {
                    return;
                }
                if (!assets) {
                    console.error('can not load hangup prefab:' + url);
                    return;
                }
                cell.destroyAllChildren();
                const node = NodeUtils.instantiate(assets);
                node.zIndex = 1;
                cell.addChild(node);
                this.updatePage(node, selPoint, this.selectedChapter, page);
            });
        }

        //每页数量
        if (!this.pageViewCtrl) {
            this.pageViewCtrl = PageViewUtils.createCells(
                listNode,
                prefab,
                getCellTypeID,
                updateCell,
                {
                    pageRowCount: 1,
                    pageColCount: 1
                }
            );
        }

        this.pageViewCtrl.resetCapacity(pageList.length);
        this.pageViewCtrl.updateAll();
    }


    /**
     * 更新页面
     * @param cell 
     * @param selPoint 
     * @param chapterId 
     * @param pageIndex 
     */
    protected updatePage(
        cell: cc.Node,
        selPoint: cc.Node,
        chapterId: number,
        pageIndex: number
    ): void {
        if (!cell || !selPoint) {
            return;
        }
        const pageMap = CEStage.chapterStage.get(chapterId);
        const pointList = pageMap.get(pageIndex);
        if (!pointList) {
            return;
        }

        const posNodes = cell.children[0].children;
        cell.children[0].active = false;
        if (posNodes.length !== pointList.length) {
            console.error('挂机地图配置关卡长度 !== ui设置关卡长度：' + chapterId + ', ' + pageIndex + '; logic = ' + pointList.length + ', ui = ' + posNodes.length);
        }
        const showLen = Math.min(posNodes.length, pointList.length);

        //释放旧的
        const cellChs = cell.children;
        for (let i = 1, len = cell.children.length; i < len; i++) {
            cellChs[i].destroy();
        }

        let selectIndex = -1;

        //更新按钮状态
        const updateBtnShows = () => {

            const player = MyServer.sdPlayer;

            for (let i = 0; i < showLen; i++) {
                const btn = cellChs[i + 1];
                if (!btn) {
                    break;
                }

                const btnChs = btn.children[0].children;

                btnChs[0].active = i === selectIndex;
                if (!SDStage.isPointOpen(player, pointList[i])) {
                    for (let j = btnChs.length - 1; j >= 1; j--) {
                        btnChs[j].active = j === 2;
                    }
                    continue;
                }

                for (let j = btnChs.length - 1; j >= 1; j--) {
                    switch (j) {
                        case 1:
                            btnChs[j].active = true;
                            break;
                        case 2:
                            btnChs[j].active = false;
                            break;
                        case 3:
                            btnChs[j].active = pointList[i] === player.battleStage.battleStageId;
                            break;
                    }
                }
            }
        };

        for (let i = 0; i < showLen; i++) {
            const btn = NodeUtils.instantiate(selPoint);
            const ch = posNodes[i];
            btn.x = ch.x;
            btn.y = ch.y;
            btn.active = true;

            btn.zIndex = i + 2;
            cell.addChild(btn);

            //序号
            const idxNode = btn.children[1].getComponent(cc.Label);
            idxNode.string = (i + 1) + '';

            const config = CDStage.getData(pointList[i]);
            if (!config) {
                continue;
            }

            //点击
            Button.addDefaultListener(btn, () => {
                //已到达
                // if (MyServer.sdPlayer.battleStage.battleStageId) {
                //     SuspendTip.add('请先通过关卡！');
                //     return;
                // }
                selectIndex = i;
                this.selectPoint(config);

                // updateBtnShows();

            });
        }

        //默认选中
        {
            selectIndex = pointList.length - 1;
            const id = MyServer.sdPlayer.battleStage.battleStageId;
            for (let i = 1; i < pointList.length; i++) {
                if (pointList[i] >= id) {
                    selectIndex = i - 1;
                    break;
                }
            }
            updateBtnShows();
            this.selectPoint(CDStage.getData(pointList[selectIndex]));

            IAsync.on(WndHangup.SELECT_HANGUP_POINT_EVENT, this, updateBtnShows);
            IAsync.on(GameStage.EVENT_ID, this, (idx: number) => {
                if (idx === E_GameStage.BATTLE_STAGE_ID || idx === E_GameStage.BATTLE_STAGE_MAX_ID) {
                    updateBtnShows();
                }
            });
        }
    }


    /**
     * 选择难度
     * @param config 
     */
    protected selectDifficulty(config: CDStageMainChapter): void {
        const chapter = config.preChapter + 1;
        this.initPageView(chapter);
    }


    /**
     * 选择关卡点
     * @param config 
     */
    protected selectPoint(config: CDStage): void {
        if (!config) {
            return;
        }

        // console.log('关卡id：' + config.id + ', name = ' + config.name + ', desc = ' + config.desc + ', drop = ' + config.dropDesc);

        this.selectPointConfig = config;
        IAsync.dispatch(WndHangup.SELECT_HANGUP_POINT_EVENT);

        //名称
        {
            const word = NodeUtils.getChildByName(this.prefabUINode, 'name_bg').children[0].getComponent(cc.Label);
            word.string = LanguageUtils.getV(config.name);
        }

        //描述
        {
            const word = NodeUtils.getChildByName(this.prefabUINode, 'point_desc').getComponent(cc.Label);
            word.string = LanguageUtils.getV(config.desc);
        }

        //掉落描述
        {
            const word = NodeUtils.getChildByName(this.prefabUINode, 'drop_desc').getComponent(cc.Label);
            word.string = LanguageUtils.getV(config.dropDesc);
        }
    }


    /**
     * 选择主线关卡
     */
    protected selectMainChapter(): void {
        if (!this.selectPointConfig) {
            return;
        }
        IAsync.on(Proto.reqMainStage(this.selectPointConfig.id), this, (code: number) => {
            if (code === 0) {
                SuspendTip.add('主线关卡切换成功！');
            }
            else if (code === 1) {
                SuspendTip.add('关卡未解锁！');
            }
            IAsync.dispatch(WndHangup.SELECT_HANGUP_POINT_EVENT);
            return true;
        });
    }


    /**
     * 选择挂机关卡
     */
    protected selectHangupChapter(): void {
        if (!this.selectPointConfig) {
            return;
        }
        IAsync.on(Proto.reqHangupStage(this.selectPointConfig.id), this, (code: number) => {
            if (code === 0) {
                SuspendTip.add('挂机关卡切换成功！');
            }
            else if (code === 1) {
                SuspendTip.add('关卡未解锁！');
            }
            return true;
        });
    }
}
