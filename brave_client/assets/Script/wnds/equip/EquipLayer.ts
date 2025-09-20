import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { BinarySearch } from "../../api/math/BinarySearch";
import { SortUtils } from "../../api/math/SortUtils";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_Consts } from "../../consts/Consts";
import { E_UIConfig } from "../../data/defines/E_UIConfig";
import { E_BagType } from "../../data/defs/com/E_BagType";
import { E_EquipPos } from "../../data/defs/equip/E_EquipPos";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { CDEquipment } from "../../data/excel/CDEquipment";
import { CDEquipmentLevel } from "../../data/excel/CDEquipmentLevel";
import { CDItem } from "../../data/excel/CDItem";
import { MyServer } from "../../data/MyServer";
import { SDBag } from "../../data/server/SDBag";
import { SDEquip } from "../../data/server/SDEquip";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { BagUtils } from "../../utils/BagUtils";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { guideTool } from "../guide/guideTool";
import { WndEquipDetail } from "./detail/WndEquipDetail";
import EquipUIComp from "./EquipUIComp";

//装备页面类型
const LAYER_BAG_TYPES = [E_BagType.Equip, E_BagType.MagicCrystal, E_BagType.Item];
/**分解更新 */
const SMELT_UPDATE_EVENT_ID = 'EquipReforge_SmeltUpdate';
/**选中标志 */
const SMELT_SELECT_FLAG = 'EquipReforge_SelectFlag';
/**点击标志 */
const CLICK_FLAG = 'EquipReforgeCellClickFlag';
/**选中事件id */
const SEL_EVENT_ID = 'EquipReforge_SelectCell';

/** 已穿上的装备id和位置信息*/
interface objEquipInfo {
    id: number,
    idx: number
}

/**
 * 装备界面
 */
export class EquipLayer extends cc.Node {

    /**当前页面 */
    public static instance: EquipLayer = null;

    /**预制节点 */
    protected prefabNode: cc.Node = null;
    /**3个翻页 */
    protected pageViewList: cc.Node[] = [];
    /**页面初始化完毕 */
    protected pageInited: boolean[] = [];
    /**当前页面序号 */
    protected curSelPageIndex = -1;
    /**箭头对象池 */
    private arrowNodePool: cc.NodePool = new cc.NodePool();
    /**在分解模式 */
    protected inSmeltMode = false;
    /**要分解的id */
    protected smeltIDs: number[] = [];
    /**选中ID */
    protected selectedLeftCommonEquipID = -1;
    /**列表控制 */
    protected equipCtrl: PageViewCtrl = null;
    /**分解按钮 */
    protected btn_decompose: cc.Node = null;


    /**
     * 构造
     * @param cb 
     */
    public constructor(cb: Function) {
        super();
        EquipLayer.instance = this;
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/zhuangbei/zhuangbei', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);
            cb && cb();

            //初始化ui
            this.prefabNode = node;
            this.initarrowNodePool();
            this.initUI();
        });
    }


    /**
     * 释放
     * @returns 
     */
    public destroy(): boolean {
        if (EquipLayer.instance === this) {
            EquipLayer.instance = null;
        }
        return super.destroy();
    }

    /**创建箭头对象池 */
    private initarrowNodePool() {
        for (let i = 0; i < 20; ++i) {
            let node = new cc.Node;
            node.name = 'greenArrow';
            node.addComponent(cc.Sprite);
            Loader.loadDynamicSprite(node, 'images/zhuangbei/zhuangbei_shengji');
            this.arrowNodePool.put(node); // 通过 put 接口放入对象池
        }
    }


    /**初始化ui */
    protected initUI(): void {
        //初始化
        const pageList = this.pageViewList;
        const pvr = NodeUtils.getChildByName(this.prefabNode, 'page_view_root');
        for (let i = 0; i < LAYER_BAG_TYPES.length; i++) {
            if (i === 0) {
                pageList[i] = pvr;
            }
            else {
                const v = NodeUtils.instantiate(pvr);
                pvr.parent.addChild(v);
                pageList[i] = v;
            }
            if (pageList[i] && cc.isValid(pageList[i])) {
                pageList[i].active = false;
            }
            this.pageInited[i] = false;
        }
        this.initDecomPoseView();
        //默认打开道具列表
        this.openPage(0);
        //默认进来以上次排序好的为准
        IAsync.dispatch(EquipUIComp.SORT_EVENT_ID, false);
    }

    /**初始化分解相关信息*/
    private initDecomPoseView() {
        //更新按钮状态
        const updateSmeltMode = () => {
            const ac = this.inSmeltMode = !this.inSmeltMode;
            if (!ac) {
                this.smeltIDs.length = 0;
            }
            btn_sort.active = !ac;
            mask.active = ac;
            this.btn_decompose.active = !ac;
            smeltCancel.active = ac;
            smeltAll.active = ac;
            smeltSure.active = ac;
            smeltReward.active = ac;
            IAsync.dispatch(SMELT_UPDATE_EVENT_ID);
            this.equipCtrl.updateAll();
        };

        //分解时的遮罩
        const mask = NodeUtils.getChildByName(this.prefabNode, 'mask');

        //分解按钮
        this.btn_decompose = NodeUtils.getChildByName(this.prefabNode, 'btn_decompose');
        Button.addDefaultListener(this.btn_decompose, updateSmeltMode);
        //整理
        const btn_sort = NodeUtils.getChildByName(this.prefabNode, 'btn_sort');
        Button.addDefaultListener(btn_sort, () => {
            // SuspendTip.add('设计为页面，不是独立窗体');
        });
        //取消分解
        const smeltCancel = NodeUtils.getChildByName(this.prefabNode, 'btn_smelt_cancel');
        Button.addDefaultListener(smeltCancel, updateSmeltMode);

        //全选
        const smeltAll = NodeUtils.getChildByName(this.prefabNode, 'btn_smelt_all');
        const em = MyServer.sdPlayer.equipManager;
        Button.addDefaultListener(smeltAll, () => {
            /**已穿装备 */
            let wearedIdList: number[] = [];
            for (let i = E_EquipPos.Unknown + 1; i < E_EquipPos.EnumCount; i++) {
                const wid = em.getWear(i);
                if (wid && wid > 0) {
                    wearedIdList.push(wid);
                }
            }
            const ks = em.getEquipKeys();
            this.smeltIDs.length = 0;
            for (let i = 0, len = ks.length; i < len; i++) {
                if (wearedIdList.indexOf(ks[i]) < 0) {
                    this.smeltIDs.push(ks[i]);
                }
            }
            IAsync.dispatch(SMELT_UPDATE_EVENT_ID);
        });
        //确定分解
        const smeltSure = NodeUtils.getChildByName(this.prefabNode, 'btn_smelt_sure');
        Button.addDefaultListener(smeltSure, () => {
            if (this.smeltIDs.length > 0) {
                this.smeltEquip();
                updateSmeltMode();
            }
            else {
                SuspendTip.add('请选择要分解的装备！');
            }
        });

        //分解所得
        const smeltReward = NodeUtils.getChildByName(this.prefabNode, 'smelt_reward');
        const smeltIcon = NodeUtils.getChildByName(smeltReward, 'confirm_icon');
        const smeltNum = NodeUtils.getChildByName(smeltReward, 'confirm_num').getComponent(cc.Label);
        ComItemNodeUtils.loadItemIconRes(smeltIcon, CDEquipmentLevel.datas.getValues()[0].smeltItem);

        const updateSmeltRewardNum = () => {
            const list = this.smeltIDs;
            const player = MyServer.sdPlayer;
            let v = 0;
            for (let i = 0, len = list.length; i < len; i++) {
                const equip = player.equipManager.getEquip(list[i]);
                if (!equip) {
                    continue;
                }
                const strengthConfig = SDEquip.getStrengthConfig(equip);
                const levelConfig = SDEquip.getLevelConfig(equip);
                const rv = SDEquip.getEquipSmeltReturnNum(strengthConfig, levelConfig);
                v += rv;
            }
            smeltNum.string = StringUtils.getBigNumberShow(v);

        };
        IAsync.on(SMELT_UPDATE_EVENT_ID, smeltReward, () => {
            ITimer.callLater(smeltReward, updateSmeltRewardNum);
        });
    }

    /**
     * 分解装备
     */
    protected smeltEquip(): void {
        const ids = [];
        for (let i = 0; i < this.smeltIDs.length; i++) {
            ids[i] = this.smeltIDs[i];
        }
        AudioMgr.play('equip_fenjie', null, false, E_Consts.EFFGROUP);
        IAsync.on(Proto.reqEquipSmelt(ids), this, (code: number, drop: string) => {
            if (code === 0) {
                WndGetReward.open(drop);
                // SuspendTip.add('分解成功！');
            }
            return true;
        });
    }

    /**
     * 初始化指定页面
     * @param pageIndex 
     */
    public openPage(pageIndex: number): void {
        const pageList = this.pageViewList;
        //只在装备中显示分解按钮
        this.btn_decompose.active = LAYER_BAG_TYPES[pageIndex] === E_BagType.Equip;
        this.curSelPageIndex = pageIndex;

        //列表可视化
        for (let i = pageList.length - 1; i >= 0; i--) {
            if (pageList[i]) {
                pageList[i].active = i === pageIndex;
            }
        }

        //列表已存在
        if (this.pageInited[pageIndex]) {
            return;
        }

        //通用
        const zbdb = NodeUtils.getChildByName(this.prefabNode, 'zhuangbei_ diban');
        const itemPrefab = NodeUtils.getChildByName(zbdb, 'equip_item_prefab');

        //初始化界面
        switch (LAYER_BAG_TYPES[pageIndex]) {
            case E_BagType.Equip:
                this.initBagEquip(pageList[pageIndex], itemPrefab, pageIndex);
                break;

            default:
                this.initBagItem(LAYER_BAG_TYPES[pageIndex], pageList[pageIndex], itemPrefab, pageIndex);
                break;
        }

        //改变标志
        this.pageInited[pageIndex] = true;
    }


    /**
     * 道具默认
     * @param bagType 
     * @param node 
     * @param prefab 
     * @param pageIndex 
     */
    protected initBagItem(bagType: E_BagType, node: cc.Node, prefab: cc.Node, pageIndex: number): void {
        const typeList = [];
        const idList = [];

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = typeList[idx];
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = 0;
                typeID[1] = -idx;
            }
        };

        const updateCell = (type: E_ItemType, id: number, cell: cc.Node, dataIndex: number) => {
            const chs = cell.children;
            if (dataIndex >= idList.length) {
                chs[0].active = true;
                chs[1].active = false;
            }
            else {
                chs[0].active = false;
                chs[1].active = true;
                ComItemNodeUtils.updateInfo(type, id, chs[1]);
            }
        };

        //每页数量
        const ctrl = PageViewUtils.createCells(
            node,
            prefab,
            getCellTypeID,
            updateCell,
            {
                cellDx: E_UIConfig.EquipItemPageViewDx as number,
                cellDy: E_UIConfig.EquipItemPageViewDy as number,
                contentLayerBatch: true
            }
        );

        //更新容量
        const resetCapacity = () => {
            const count = idList.length;
            const capacity = ctrl.pageCapacity;
            const size = Math.max(1, Math.round(count / capacity) * capacity);
            ctrl.resetCapacity(size);
            ctrl.updateAll();
        }

        //更新总量
        BagUtils.loadBagtypeID(bagType, typeList, idList);
        resetCapacity();

        //新建和销毁
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), node, (id: number, newNum: number, oldNum: number) => {
            const itemConfig = CDItem.getData(id);
            if (!itemConfig || itemConfig.bagType !== bagType) {
                return;
            }
            if (newNum === oldNum) {
                return;
            }
            if (newNum === 0) {
                const idx = idList.indexOf(id);
                if (idx >= 0) {
                    typeList.splice(idx, 1);
                    idList.splice(idx, 1);
                    resetCapacity();
                }
            }
            else if (oldNum === 0) {
                typeList.push(itemConfig.itemType);
                idList.push(id);
                resetCapacity();
            }
            else {
                const cell = ctrl.getCell(itemConfig.itemType, id);
                if (cell) {
                    ComItemNodeUtils.updateInfo(itemConfig.itemType, id, cell);
                }
            }
        });

        //排序监听
        IAsync.on(EquipUIComp.SORT_EVENT_ID, this, (isNewSort: boolean) => {
            if (this.curSelPageIndex === pageIndex) {
                this.sortList(typeList, idList, isNewSort, ctrl.resetCapacity);
            }
        });
    }


    /**背包里有比他身上穿的战力更强的就显示
     * 
     * @param cell 装备item
     * @param id  装备id
     */
    private createGreenArrow(cell: cc.Node, id: number) {
        ITimer.once(100, cell, () => {
            let curEquipScore = this.getEquipScore(id);
            let curEquipGroup = this.getEquipGroup(id);
            //清除所有绿色箭头
            let greenArrow = cell.getChildByName('greenArrow');
            if (greenArrow) {
                greenArrow.x = 0;
                greenArrow.y = 0;
                greenArrow.cleanup();
                greenArrow.parent = null;
                this.arrowNodePool.put(greenArrow);
                greenArrow = null;
            }
            for (let i = E_EquipPos.Unknown + 1; i < E_EquipPos.EnumCount; i++) {
                const em = MyServer.sdPlayer.equipManager;
                const wid = em.getWear(i);
                //当前位置有穿戴装备
                if (wid !== 0) {
                    let group = this.getEquipGroup(wid);
                    //同个部位去比较战力
                    if (curEquipGroup === group) {
                        let score = this.getEquipScore(wid);
                        //装备栏的战力比物品列表的战力大 增加箭头
                        if (curEquipScore > score) {
                            this.addGreenArrow(cell);
                            return;
                        }
                    }
                }
                else {
                    //同装备位置显示箭头 
                    if (i == curEquipGroup) {
                        this.addGreenArrow(cell);
                    }

                }
            }
        })

    }

    /**增加箭头
     * 
     * @param parent 父节点
     */
    private addGreenArrow(parent) {
        let node = null;
        if (this.arrowNodePool.size() > 0) {
            node = this.arrowNodePool.get();
        } else {
            node = new cc.Node;
            node.name = 'greenArrow';
            node.addComponent(cc.Sprite);
            Loader.loadDynamicSprite(node, 'images/zhuangbei/zhuangbei_shengji');
        }
        let offset = 5;
        cc.tween(node)
            .repeatForever(
                cc.tween(node)
                    .by(0.5, { y: offset })
                    .by(0.5, { y: -offset })
                    .start()
            )
            .start();
        node.x = parent.width / 2 - 10;
        node.y = parent.height / 2 - 16;
        parent.addChild(node);

    }

    /**获取装备部位
     * 
     * @param id 装备ID
     */
    private getEquipGroup(id) {
        const equip = MyServer.sdPlayer.equipManager.getEquip(id);
        if (equip) {
            const config = CDEquipment.getData(equip.configId);
            const pos = config.group;
            return pos;
        }
        return undefined;

    }

    /** 获取装备战力*/
    private getEquipScore(id: number) {
        let curScore = 0;
        const equip = MyServer.sdPlayer.equipManager.getEquip(id);
        curScore = SDEquip.getFightScore(equip);
        return curScore;
    }


    /**
     * 初始化装备
     * @param node 
     * @param prefab 
     * @param pageIndex 
     */
    protected initBagEquip(node: cc.Node, prefab: cc.Node, pageIndex: number): void {

        const bagType = E_BagType.Equip;
        const typeList = [];
        const idList = [];

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = typeList[idx];
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = 1;
                typeID[1] = -idx;
            }
        };

        let pageView = NodeUtils.getChildByName(node, 'page_view').getComponent(cc.PageView);
        /**点击开始时间 */
        let clickStartTime = null;
        /**是否可以拖动物品*/
        let isMoveItem = false;
        /** 是否可以创建物品*/
        let isCreateItem = false;
        /** 新的拖动item节点*/
        let newItem: cc.Node = null;

        //选中标志
        const smeltSelIcon = NodeUtils.getChildByName(this.prefabNode, 'smelt_select_icon');
        smeltSelIcon.active = false;

        const updateCell = (type: E_ItemType, id: number, outCell: cc.Node, dataIndex: number) => {

            const chs = outCell.children;
            if (dataIndex >= idList.length) {
                chs[0].active = true;
                chs[1].active = false;
                EquipLayer.addEquipLockFlag(outCell, dataIndex);
                return
            }

            chs[0].active = false;
            chs[1].active = true;

            const cell = chs[1];
            if (dataIndex === 0) {
                cell.name = guideTool.getGuideBtnNameByIdx(8);
            }

            //分解模式下 武器item点击方式
            if (this.inSmeltMode) {
                ComItemNodeUtils.updateInfo(type, id, cell, CLICK_FLAG);
            }
            else {
                ComItemNodeUtils.updateInfo(type, id, cell, null);
                Button.removeDefaultListener(cell);

                /**当手指触点落在目标节点区域内时 */
                const _onTouchStart = () => {
                    clickStartTime = ITimer.getClientTime();
                };

                /**当手指在屏幕上移动时 */
                const _onTouchMove = (e) => {
                    if (isMoveItem) {
                        if (isCreateItem) {
                            //创建拖拽的物品ICON
                            newItem = cc.instantiate(prefab);
                            ComItemNodeUtils.updateInfo(type, id, newItem, null);
                            this.prefabNode.addChild(newItem);
                            isCreateItem = false;
                        }
                        let local = e.getLocation();
                        let nodep = cc.v3(local.x, local.y);
                        let np = this.prefabNode.parent.convertToNodeSpaceAR(nodep);
                        if (newItem && cc.isValid(newItem)) {
                            newItem.setPosition(np);
                        }
                    }

                    //拖拽物品
                    if (clickStartTime > 0
                        && !newItem
                        && ITimer.getClientTime() - clickStartTime >= 200) {
                        pageView.enabled = false;
                        isCreateItem = true;
                        isMoveItem = true;
                    }
                };

                /**移除复制的武器Item */
                const destoryNewItem = (checkClick: boolean) => {
                    pageView.enabled = true;
                    if (checkClick && clickStartTime > 0 && !isMoveItem) {
                        WndEquipDetail.open(id);
                    }

                    isMoveItem = false;
                    clickStartTime = 0;

                    if (newItem) {
                        let compSrc = this.prefabNode.getComponent(EquipUIComp);
                        let root = NodeUtils.getChildByName(this.prefabNode, 'wupinkuang_02');
                        let wpos = newItem.parent.convertToWorldSpaceAR(newItem.position);
                        let npos = root.convertToNodeSpaceAR(wpos);
                        compSrc.waearEquip(cc.v2(npos.x, npos.y), id);
                        newItem.destroy();
                        newItem = null;
                    }
                };

                Button.addDefaultListener(
                    cell,
                    null,
                    null,
                    _onTouchStart,
                    _onTouchMove,
                    () => {
                        destoryNewItem(true);
                    },
                    () => {
                        destoryNewItem(false);
                    }
                );
            }

            //选中标志初始化
            let selFlag: cc.Node = cell[SMELT_SELECT_FLAG];
            if (!selFlag) {
                selFlag = cell[SMELT_SELECT_FLAG] = NodeUtils.instantiate(smeltSelIcon);
                selFlag.zIndex = 99;
                cell.addChild(selFlag);
            }
            if (this.inSmeltMode) {
                cell.gray = false;
                const idx = this.smeltIDs.indexOf(id);
                selFlag.active = idx >= 0;
                return;
            }
            selFlag.active = false;
            this.createGreenArrow(cell, id);
        };

        //每页数量
        this.equipCtrl = PageViewUtils.createCells(
            node,
            prefab,
            getCellTypeID,
            updateCell,
            {
                cellDx: E_UIConfig.EquipItemPageViewDx as number,
                cellDy: E_UIConfig.EquipItemPageViewDy as number,
                contentLayerBatch: true
            }
        );

        //更新容量
        const resetCapacity = () => {
            const count = Math.max(SDBag.getBagCapacity(MyServer.sdPlayer), idList.length);
            const capacity = this.equipCtrl.pageCapacity;
            const size = Math.max(1, Math.ceil(count / capacity) * capacity);
            this.equipCtrl.resetCapacity(size);
        }

        //更新总量
        BagUtils.loadBagtypeID(bagType, typeList, idList);

        //新建和销毁
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Create), node, (id: number) => {
            typeList.push(E_ItemType.Equip);
            idList.push(id);
            resetCapacity();
        });

        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Destroy), node, (id: number) => {
            const idx = idList.indexOf(id);
            if (idx >= 0) {
                typeList.splice(idx, 1);
                idList.splice(idx, 1);
                resetCapacity();
            }
        });

        /** 用于储存已穿上去的装备id跟列表位置信息 */
        let idInfoList: objEquipInfo[] = [];
        /**储存排序前所有的列表*/
        let beforeSortList = idList.slice();

        /**根据已经穿上去的装备更新装备列表 */
        for (let i = E_EquipPos.Unknown + 1; i < E_EquipPos.EnumCount; i++) {
            const em = MyServer.sdPlayer.equipManager;
            const wid = em.getWear(i);
            if (wid !== 0) {
                const idx = idList.indexOf(wid);
                let obj: objEquipInfo = { id: wid, idx: idx };
                idInfoList.push(obj);
                typeList.splice(idx, 1);
                idList.splice(idx, 1);
            }
        }

        resetCapacity();

        //装备脱下装备还原
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Resume), node, (id: number) => {
            typeList.push(E_ItemType.Equip);
            for (let i = 0; i < idInfoList.length; ++i) {
                if (idInfoList[i].id == id) {
                    idList.splice(idInfoList[i].idx, 0, id);
                }
            }
            resetCapacity();
            this.equipCtrl.updateAll();
        });

        //装备脱下装备消失
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Hide), node, (id: number) => {
            const idx = idList.indexOf(id);
            //是否储存
            let isSave = true;
            if (idx >= 0) {
                for (let i = 0; i < idInfoList.length; ++i) {
                    //已存在不储存
                    if (idInfoList[i].id == id) {
                        isSave = false;
                    }
                }
                if (isSave) {
                    let obj: objEquipInfo = { id: id, idx: idx };
                    idInfoList.push(obj);
                }
                typeList.splice(idx, 1);
                idList.splice(idx, 1);
                resetCapacity();
                this.equipCtrl.updateAll();
            }
        });

        //更新
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Update), node, (equipId: number) => {
            const cell = this.equipCtrl.getCell(E_ItemType.Equip, equipId);
            if (cell) {
                ComItemNodeUtils.updateInfo(E_ItemType.Equip, equipId, cell);
            }
        });

        //排序监听
        IAsync.on(EquipUIComp.SORT_EVENT_ID, this, (isNewSort: boolean) => {
            if (this.curSelPageIndex === pageIndex) {
                //排序后重新赋值位置信息(防止点击整理按钮 位置信息储存错误)
                this.sortList(E_ItemType.Equip, beforeSortList, isNewSort, () => {
                    for (let i = 0; i < idInfoList.length; ++i) {
                        const idx = beforeSortList.indexOf(idInfoList[i].id);
                        if (idx > 0) {
                            idInfoList[i].idx = idx;
                        }
                    }
                });
                this.sortList(E_ItemType.Equip, idList, isNewSort, () => {
                    resetCapacity();
                    this.equipCtrl.updateAll();
                });
            }
        });

        //分解点击事件
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ITEM_CUSTOM_CLICK), this, (flag: string, id: number) => {
            if (CLICK_FLAG === flag) {
                if (this.inSmeltMode) {
                    const idx = this.smeltIDs.indexOf(id);
                    if (idx === -1) {
                        this.smeltIDs.push(id);
                    }
                    else {
                        this.smeltIDs.splice(idx, 1);
                    }
                    IAsync.dispatch(SMELT_UPDATE_EVENT_ID);
                }
                else {
                    WndMgr.close(WndEquipDetail);
                    WndEquipDetail.open(id, true, SEL_EVENT_ID);
                }
            }
        });

        //更新分解事件
        IAsync.on(SMELT_UPDATE_EVENT_ID, this, () => {
            ITimer.callLater(this, this.equipCtrl.updateAll);
        });
    }


    /**
     * 排序
     * @param typeList 
     * @param idList 
     * @param isNewSort 
     * @param cb 
     */
    protected sortList(typeList: number[] | E_ItemType, idList: number[], isNewSort: boolean, cb?: Function): void {
        //删除无效数据
        const typeIsArray = typeList instanceof Array;
        for (let i = idList.length - 1; i >= 0; i--) {
            if (idList[i] <= 0) {
                idList.splice(i, 1);
                if (typeIsArray) {
                    (typeList as number[]).splice(i, 1);
                }
            }
        }

        const getItemConfig = (type: number, id: number) => {
            switch (type) {
                case E_ItemType.Equip:
                    {
                        const equip = player.equipManager.getEquip(id);
                        const config = SDEquip.getItemConfig(equip);
                        return config;
                    }

                default:
                    {
                        const config = CDItem.getData(id);
                        return config;
                    }
            }
        };

        const player = MyServer.sdPlayer;
        let c1: CDItem;
        let c2: CDItem;
        let v: number;

        if (typeIsArray) {
            if (isNewSort) {
                let idxs = [];
                for (let i = idList.length - 1; i >= 0; i--) {
                    idxs[i] = i;
                }

                SortUtils.quickSort(idxs, (id1: number, id2: number) => {
                    c1 = getItemConfig(typeList[id1], idList[id1]);
                    c2 = getItemConfig(typeList[id2], idList[id2]);
                    v = BagUtils.comSort(c1, c2);
                    if (v !== 0) {
                        return v;
                    }
                    return id1 - id2;
                });
                idxs = null;
            }
        }
        else {
            const t = typeList as number;

            //清除空数据
            for (let i = idList.length - 1; i >= 0; i--) {
                if (idList[i] <= 0) {
                    idList.splice(i, 1);
                }
            }

            if (t === E_ItemType.Equip) {
                EquipLayer.sortEquipID(idList, isNewSort);
            }
            else {
                SortUtils.quickSort(idList, (id1: number, id2: number) => {
                    const c1 = CDItem.getData(id1);
                    const c2 = CDItem.getData(id2);
                    return BagUtils.comSort(c1, c2);
                });
            }
        }

        cb && cb(idList.length);
    }


    /**
     * 排序装备
     * @param idList 
     * @param isNewSort 
     */
    public static sortEquipID(idList: number[], isNewSort: boolean): void {
        const player = MyServer.sdPlayer;
        let right = isNewSort ? (idList.length - 1) : 0;

        //之前的
        if (!isNewSort
            && player.equipManager.sortedEquipId > 0) {
            const idx = BinarySearch.getInsertIndex(idList, player.equipManager.sortedEquipId);
            right = BinarySearch.findEqualWhenInsert ? idx : (idx - 1);
        }

        if (right > 0) {
            SortUtils.quickSort(idList, (id1: number, id2: number) => {
                return BagUtils.sortEquip(id1, id2, player);
            }, 0, right);
        }

        //保存排序数据
        if (isNewSort) {
            EquipLayer.saveSortedID();
        }
    }


    /**保存排序id */
    private static saveSortedID(): void {
        const player = MyServer.sdPlayer;
        const ks = player.equipManager.getEquipKeys();
        if (ks.length > 0) {
            const sortedID = ks[ks.length - 1];
            if (sortedID !== player.equipManager.sortedEquipId) {
                Proto.reqEquipSetSortedID(sortedID);
            }
        }
    }


    /**
     * 添加上锁标记
     * @param cell 
     * @param dataIndex 
     */
    public static addEquipLockFlag(cell: cc.Node, dataIndex: number): void {
        const cellAny = cell as any;
        const count = SDBag.getBagCapacity(MyServer.sdPlayer);
        if (dataIndex >= count) {
            if (!cellAny.lockFlag) {
                const flag = cellAny.lockFlag = new cc.Node();
                flag.addComponent(cc.Sprite);
                flag.zIndex = 101;
                cellAny.addChild(flag);
                Loader.loadDynamicSprite(flag, 'images/zhuangbei/zhuangbei_suo');
            }
            cellAny.lockFlag.active = true;
        }
        else {
            if (cellAny.lockFlag) {
                cellAny.lockFlag.active = false;
            }
        }
    }
}