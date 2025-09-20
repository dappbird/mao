import { AudioMgr } from "../../../api/audio/AudioMgr";
import { IAsync } from "../../../api/event/IAsync";
import { Loader } from "../../../api/io/Loader";
import { MathUtils } from "../../../api/math/MathUtils";
import { Button } from "../../../api/nodes/button/Button";
import { MyNode } from "../../../api/nodes/MyNode";
import { Spine } from "../../../api/nodes/Spine";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { PageViewCtrl, PageViewUtils } from "../../../api/nodes/utils/PageViewUtils";
import { WndMgr } from "../../../api/nodes/wnd/WndMgr";
import { HashMap } from "../../../api/struct/HashMap";
import { ITimer } from "../../../api/timer/ITimer";
import { ApiUtils } from "../../../api/utils/ApiUtils";
import { StringUtils } from "../../../api/utils/StringUtils";
import { E_Consts } from "../../../consts/Consts";
import { E_UIConfig } from "../../../data/defines/E_UIConfig";
import { E_GameBaseAttr } from "../../../data/defs/com/E_GameBaseAttr";
import { E_EquipGlobal } from "../../../data/defs/equip/E_EquipGlobal";
import { E_ItemType } from "../../../data/defs/item/E_ItemType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { E_FunctionUnLockId } from "../../../data/defs/unlock/E_FunctionUnLockId";
import { CDEquipment } from "../../../data/excel/CDEquipment";
import { CDEquipmentChange } from "../../../data/excel/CDEquipmentChange";
import { CDEquipmentGlobal } from "../../../data/excel/CDEquipmentGlobal";
import { CDEquipmentLevel } from "../../../data/excel/CDEquipmentLevel";
import { CDEquipmentRMath } from "../../../data/excel/CDEquipmentRMath";
import { CDEquipmentRune } from "../../../data/excel/CDEquipmentRune";
import { CDEquipmentStrengthen } from "../../../data/excel/CDEquipmentStrengthen";
import { CDEquipmentUpgrade, E_CDEquipmentUpgrade } from "../../../data/excel/CDEquipmentUpgrade";
import { CDItem } from "../../../data/excel/CDItem";
import { CDSkill } from "../../../data/excel/CDSkill";
import { MyServer } from "../../../data/MyServer";
import { SDBag } from "../../../data/server/SDBag";
import { SDEquip } from "../../../data/server/SDEquip";
import { SDFuction } from "../../../data/server/SDFuction";
import { Equip } from "../../../data/struct/Equip";
import { E_AsyncEvent } from "../../../game/E_AsyncEvent";
import { Proto } from "../../../proto/Proto";
import { ProtoComTip } from "../../../proto/ProtoComTip";
import { ColorUtils } from "../../../utils/ColorUtils";
import { ComItemNodeUtils } from "../../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { QualityUtils } from "../../../utils/QualityUtils";
import { SuspendTip } from "../../com/SuspendTip";
import { WndGetReward } from "../../com/WndGetReward";
import { WndRuleTips } from "../../com/WndRuleTips";
import { LockFunctionUtils, lockType } from "../../utils/LockFunctionUtils";
import { WndDescUtils } from "../../utils/WndDescUtils";
import { WndEquipDetail } from "../detail/WndEquipDetail";
import { EquipLayer } from "../EquipLayer";


/**点击标志 */
const CLICK_FLAG = 'EquipReforgeCellClickFlag';
/**选中事件id */
const SEL_EVENT_ID = 'EquipReforge_SelectCell';
/**整理排序 */
const SORT_EVENT_ID = 'EquipReforge_Sort';
/**分解更新 */
const SMELT_UPDATE_EVENT_ID = 'EquipReforge_SmeltUpdate';
/**选中标志 */
const SMELT_SELECT_FLAG = 'EquipReforge_SelectFlag';
/**进阶点中 */
const LEVEL_UP_CLICK_EVENT_ID = 'EquipReforge_ClickLevelUpEquip';


/**
 * 页面
 */
const enum E_ReforgePage {
    /**重铸 */
    Reforge,
    /**洗练 */
    Recast,
    /**强化 */
    Strengthen,
    /**萃取 */
    Extract,
    /**转化 */
    Trans,
    /**进阶 */
    Levelup,
}


/**
 * 装备界面-重铸
 */
export class EquipReforgeLayer extends MyNode {
    /**当前页面 */
    public static instance: EquipReforgeLayer = null;
    /**预制节点 */
    protected prefabNode: cc.Node = null;


    /**选中页面 */
    protected selectedPageIndex = -1;
    /**选中ID */
    protected selectedLeftCommonEquipID = -1;
    /**更新所有显示 */
    protected updateAllCell: () => void = null;

    /**在分解模式 */
    protected inSmeltMode = false;
    /**要分解的id */
    protected smeltIDs: number[] = [];
    /**升级选择的装备 */
    protected levelUpEquipIDMap = new HashMap<number, number>();
    /**升级选择的装备 */
    protected levelUpEquipIDList: number[] = [];
    ctrl: PageViewCtrl;
    /**顶部分页解锁id */
    unLockIDList: E_FunctionUnLockId[];



    /**
     * 构造
     * @param cb 
     */
    public constructor(cb: Function) {
        super();
        EquipReforgeLayer.instance = this;
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/zhuangbei/equip_reforge', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }

            const node = NodeUtils.instantiate(res);
            this.addChildAtOrder(node, 1);
            cb && cb();

            this.prefabNode = node;
            this.unLockIDList = [
                E_FunctionUnLockId.equipReforge, E_FunctionUnLockId.equipRecast,
                E_FunctionUnLockId.reforgeqianghua, E_FunctionUnLockId.equipExtract,
                E_FunctionUnLockId.reforgezhuanhua, E_FunctionUnLockId.reforgejinjie];
            //let haveLock = false;

            for (let i = 0; i < this.unLockIDList.length; ++i) {
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, this.unLockIDList[i]);
                if (isUnlock) {
                    //haveLock = true;
                    this.initUI(i);
                    this.selectPage(i);
                    break;
                }
            }
            // if (!haveLock) {
            //     this.destroy();
            //     return;
            // }



            IAsync.dispatch(SORT_EVENT_ID, false);
        });
    }


    /**
     * 释放
     * @returns 
     */
    public destroy(): boolean {
        if (EquipReforgeLayer.instance === this) {
            EquipReforgeLayer.instance = null;
        }
        return super.destroy();
    }


    /**初始化ui */
    protected initUI(curClick: number): void {
        //通用
        const pvr = NodeUtils.getChildByName(this.prefabNode, 'page_view_root');
        const itemPrefab = NodeUtils.getChildByName(this.prefabNode, E_UIConfig.ComItemPrefabName);
        this.initBagEquip(pvr, itemPrefab.parent);
        let guideName = ['guide_equiprecast', 'guide_equipxilian', 'guide_equipqianghua',
            'guide_equipchuiqu', 'guide_equipzhuanhua', 'guide_equipjinjie',]
        //分页按钮
        {
            const btns = NodeUtils.getChildByName(this.prefabNode, 'tab_btns').children;
            const len = btns.length;
            let selSf = btns[0].getComponent(cc.Sprite).spriteFrame;
            let unSelSf = btns[1].getComponent(cc.Sprite).spriteFrame;
            let updateBtnState = (curIdx: number) => {
                for (let j = 0; j < len; j++) {
                    if (curIdx === j) {
                        btns[j].getComponent(cc.Sprite).spriteFrame = selSf;
                        btns[j].children[0].getComponent(cc.LabelOutline).width = 2;
                    }
                    else {
                        btns[j].getComponent(cc.Sprite).spriteFrame = unSelSf;
                        btns[j].children[0].getComponent(cc.LabelOutline).width = 1;
                    }
                }
            }
            updateBtnState(curClick);
            for (let i = 0; i < len; i++) {
                const btn = btns[i].getComponent(cc.Button);
                btn.transition = cc.Button.Transition.COLOR;
                btn.node.name = guideName[i];
                Button.addDefaultListener(btns[i], () => {
                    let cb = () => {
                        this.selectPage(i);
                        updateBtnState(i);
                    }
                    LockFunctionUtils.isShowLockTips(lockID, cb);

                });
                let unLockIDList: E_FunctionUnLockId[] = [
                    E_FunctionUnLockId.equipReforge, E_FunctionUnLockId.equipRecast,
                    E_FunctionUnLockId.reforgeqianghua, E_FunctionUnLockId.equipExtract,
                    E_FunctionUnLockId.reforgezhuanhua, E_FunctionUnLockId.reforgejinjie];
                let lockID = unLockIDList[i];
                if (lockID > 0) {
                    LockFunctionUtils.listenUnLockState(MyServer.sdPlayer, btns[i], lockID, lockType.gray);
                }
            }
        }


        //头部按钮
        {
            const btn = NodeUtils.getChildByName(this.prefabNode, 'btn_title_tip');
            Button.addDefaultListener(btn, () => {
                if (this.selectedPageIndex === E_ReforgePage.Reforge) {
                    WndRuleTips.open(LanguageUtils.getV(700006))
                } else if (this.selectedPageIndex === E_ReforgePage.Recast) {
                    WndRuleTips.open(LanguageUtils.getV(700007))
                } else if (this.selectedPageIndex === E_ReforgePage.Strengthen) {
                    WndRuleTips.open(LanguageUtils.getV(700008))
                } else if (this.selectedPageIndex === E_ReforgePage.Extract) {
                    WndRuleTips.open(LanguageUtils.getV(700009))
                } else if (this.selectedPageIndex === E_ReforgePage.Trans) {
                    WndRuleTips.open(LanguageUtils.getV(700010))
                } else if (this.selectedPageIndex === E_ReforgePage.Levelup) {
                    WndRuleTips.open(LanguageUtils.getV(700011))
                }
            });
        }

        //确定按钮
        {
            const btn = NodeUtils.getChildByName(this.prefabNode, 'btn_confirm');
            Button.addDefaultListener(btn, () => {

                this.clickConfirmBtn();
            });
        }

        //
        const updateSmeltMode = () => {
            const ac = this.inSmeltMode = !this.inSmeltMode;
            if (!ac) {
                this.smeltIDs.length = 0;
            }
            sorBtn.active = !ac;
            decomposeBtn.active = !ac;
            smeltCancel.active = ac;
            smeltAll.active = ac;
            smeltSure.active = ac;
            smeltReward.active = ac;
            IAsync.dispatch(SMELT_UPDATE_EVENT_ID);
        };

        //整理按钮
        const sorBtn = NodeUtils.getChildByName(this.prefabNode, 'btn_sort');
        Button.addDefaultListener(sorBtn, () => {
            this.clickSortBtn();
        });

        //分解按钮
        const decomposeBtn = NodeUtils.getChildByName(this.prefabNode, 'btn_decompose');
        Button.addDefaultListener(decomposeBtn, updateSmeltMode);

        //取消分解
        const smeltCancel = NodeUtils.getChildByName(this.prefabNode, 'btn_smelt_cancel');
        Button.addDefaultListener(smeltCancel, updateSmeltMode);

        //全选
        const smeltAll = NodeUtils.getChildByName(this.prefabNode, 'btn_smelt_all');
        Button.addDefaultListener(smeltAll, () => {
            const ks = MyServer.sdPlayer.equipManager.getEquipKeys();
            this.smeltIDs.length = 0;
            for (let i = 0, len = ks.length; i < len; i++) {
                this.smeltIDs[i] = ks[i];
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

        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Destroy), smeltIcon, (id: number) => {
            const idx = this.smeltIDs.indexOf(id);
            if (idx >= 0) {
                this.smeltIDs.splice(idx, 1);
                IAsync.dispatch(SMELT_UPDATE_EVENT_ID);
            }
        });

        IAsync.on(IAsync.getEventId(E_AsyncEvent.ITEM_CUSTOM_CLICK), this, (autoClickFlag: string, id: number) => {
            if (autoClickFlag === LEVEL_UP_CLICK_EVENT_ID) {
                this.removeLevelUpEquip(id);
            }
        });
    }


    /**
    * 初始化装备
    * @param node 
    * @param prefab 
    */
    protected initBagEquip(node: cc.Node, prefab: cc.Node): void {
        const idList = [];

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = E_ItemType.Equip;
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = E_ItemType.Equip;
                typeID[1] = -idx;
            }
        };

        //选中标志
        const smeltSelIcon = NodeUtils.getChildByName(this.prefabNode, 'smelt_select_icon');
        smeltSelIcon.active = false;

        const updateCell = (type: E_ItemType, id: number, cell: cc.Node, dataIndex: number) => {

            const chs = cell.children;
            if (dataIndex >= idList.length || dataIndex < 0) {
                chs[0].active = true;
                chs[1].active = false;
                EquipLayer.addEquipLockFlag(cell, dataIndex);
                return;
            }

            chs[0].active = false;
            chs[1].active = true;
            cell = chs[1];

            ComItemNodeUtils.updateInfo(type, id, cell, CLICK_FLAG);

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

            switch (this.selectedPageIndex) {
                case E_ReforgePage.Reforge:
                    cell.gray = false;
                    break;

                case E_ReforgePage.Recast:
                    cell.gray = false;
                    break;

                case E_ReforgePage.Strengthen:
                    {
                        const equip = MyServer.sdPlayer.equipManager.getEquip(id);
                        if (equip) {
                            const levelConfig = SDEquip.getLevelConfig(equip);
                            cell.gray = equip.streng >= levelConfig.maxStrengthenLevel;
                        }
                        else {
                            cell.gray = false;
                        }
                    }
                    break;

                case E_ReforgePage.Extract:
                    {
                        if (SDEquip.isCanExtract(MyServer.sdPlayer, id)) {
                            cell.gray = false;
                        }
                        else {
                            cell.gray = true;
                        }
                    }
                    break;

                case E_ReforgePage.Trans:
                    {
                        if (0 === SDEquip.isCanChange(MyServer.sdPlayer, id, false)) {
                            cell.gray = false;
                        }
                        else {
                            cell.gray = true;
                        }
                    }
                    break;

                case E_ReforgePage.Levelup:
                    {
                        if (0 === SDEquip.isCanLevelUp(MyServer.sdPlayer, id, this.levelUpEquipIDList.length > 0 ? this.levelUpEquipIDList[0] : 0)) {
                            cell.gray = false;
                        }
                        else {
                            cell.gray = true;
                        }
                    }
                    break;

                default:
                    break;
            }
        };

        //每页数量
        this.ctrl = PageViewUtils.createCells(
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
        this.updateAllCell = this.ctrl.updateAll;

        //更新总量
        const resetCapacity = () => {
            const count = Math.max(SDBag.getBagCapacity(MyServer.sdPlayer), idList.length);
            const capacity = this.ctrl.pageCapacity;
            const size = Math.max(1, Math.ceil(count / capacity) * capacity);
            this.ctrl.resetCapacity(size);
            this.updateAllCell();
        }

        //初始化现有id
        {
            const equipIds = MyServer.sdPlayer.equipManager.getEquipKeys();
            for (let i = 0, len = equipIds.length; i < len; i++) {
                idList.push(equipIds[i]);
            }
            resetCapacity();
        }

        //新建
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Create), node, (id: number) => {
            idList.push(id);
            resetCapacity();
        });

        //销毁
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Destroy), node, (id: number) => {
            if (this.selectedLeftCommonEquipID === id) {
                this.selectLeftComEquip(-1);
            }
            if (this.levelUpEquipIDList.indexOf(id) >= 0) {
                this.removeLevelUpEquip(id);
            }
            const idx = idList.indexOf(id);
            if (idx >= 0) {
                idList[idx] = -id;
                const cell = this.ctrl.getCell(E_ItemType.Equip, id);
                if (cell) {
                    updateCell(E_ItemType.Equip, idList[idx], cell, idx);
                }
            }
        });

        //更新
        IAsync.on(IAsync.getEventId(E_AsyncEvent.Equip_Update), node, (equipId: number) => {
            const cell = this.ctrl.getCell(E_ItemType.Equip, equipId);
            if (cell) {
                updateCell(E_ItemType.Equip, equipId, cell, idList.indexOf(equipId));
            }
        });

        //点击事件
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
            ITimer.callLater(this, this.ctrl.updateAll);
        });

        //选择事件
        IAsync.on(SEL_EVENT_ID, this, (id: number) => {
            if (this.selectedPageIndex === E_ReforgePage.Levelup) {
                this.addLevelUpEquip(id);
            }
            else {
                this.selectLeftComEquip(id);
            }
        });

        //整理
        IAsync.on(SORT_EVENT_ID, this, (isNewSort: boolean) => {
            for (let i = idList.length - 1; i >= 0; i--) {
                if (idList[i] <= 0) {
                    idList.splice(i, 1);
                }
            }
            EquipLayer.sortEquipID(idList, isNewSort);
            resetCapacity();
        });
    }


    /**
     * 选中页面
     * @param pageIndex 
     */
    protected selectPage(pageIndex: E_ReforgePage): void {
        if (this.selectedPageIndex !== pageIndex) {
            const pages = NodeUtils.getChildByName(this.prefabNode, 'tab_layers').children;
            for (let i = 0, len = pages.length; i < len; i++) {
                pages[i].active = i === pageIndex;      //更新可见
            }
            this.selectedPageIndex = pageIndex;
        }
        this.selectLeftComEquip(this.selectedLeftCommonEquipID);
        this.updateAllCell();

        //标题
        const btns = NodeUtils.getChildByName(this.prefabNode, 'tab_btns').children;
        const title = NodeUtils.getChildByName(this.prefabNode, 'wnd_title_label').getComponent(cc.Label);
        title.string = btns[pageIndex].children[0].getComponent(cc.Label).string;
    }


    /**
     * 移除进阶装备
     * @param equipID 
     */
    protected removeLevelUpEquip(equipID: number): void {
        const idx = this.levelUpEquipIDList.indexOf(equipID);
        if (idx >= 0) {
            this.levelUpEquipIDList.splice(idx, 1);
        }
        this.levelUpEquipIDMap.remove(equipID);

        if (this.selectedPageIndex === E_ReforgePage.Levelup) {
            this.initConsume(true, null, null, null, null);
            this.initPageNode(true, null, null, null, null);
        }
    }


    /**
     * 选择进阶装备
     * @param equipID 
     */
    protected addLevelUpEquip(equipID: number): void {
        //去重
        if (this.levelUpEquipIDList.indexOf(equipID) >= 0) {
            SuspendTip.add('同一装备只能选择一次');
            return;
        }

        const maxCount = 4;
        if (this.levelUpEquipIDList.length >= maxCount) {
            SuspendTip.add('最多只能选择' + maxCount + '个装备');
            return;
        }

        //不符合的去掉
        this.levelUpEquipIDList.push(equipID);
        const c = SDEquip.isCanLevelUpList(MyServer.sdPlayer, this.levelUpEquipIDList, null, this.levelUpEquipIDList.length <= 1);
        if (c > 0 && c !== 7) {
            this.levelUpEquipIDList.pop();
            this.addLevelUpTip(c, equipID);
            return;
        }

        //存入指定位置
        const vs = this.levelUpEquipIDMap.getValues();
        for (let i = 0; i < maxCount; i++) {
            if (vs.indexOf(i + 1) === -1) {
                this.levelUpEquipIDMap.put(equipID, i + 1);
                break;
            }
        }

        this.initConsume(true, null, null, null, null);
        this.initPageNode(true, null, null, null, null);
    }


    /**
     * 选中装备
     * @param equipID 
     */
    protected selectLeftComEquip(equipID: number): void {
        //记录
        this.selectedLeftCommonEquipID = equipID;

        //获取基础信息
        const active = equipID > 0;
        let equip: Equip = null;
        let itemConfig: CDItem = null;
        let equipConfig: CDEquipment = null;
        let levelConfig: CDEquipmentLevel = null;
        let strengthenConfig: CDEquipmentStrengthen = null;

        if (active) {
            equip = MyServer.sdPlayer.equipManager.getEquip(equipID);
            itemConfig = SDEquip.getItemConfig(equip);
            equipConfig = SDEquip.getEquipConfig(equip);
            levelConfig = SDEquip.getLevelConfig(equip);
            strengthenConfig = SDEquip.getStrengthConfig(equip);
        }

        this.initLeftComEquipNode(active, equip, equipConfig, itemConfig); //左侧通用
        this.initConsume(active, equip, equipConfig, levelConfig, strengthenConfig);        //消耗的道具
        this.initPageNode(active, equip, equipConfig, levelConfig, strengthenConfig);       //初始化各个界面
    }


    /**
     * 左侧通用武器ICON
     * @param active 
     * @param equip 
     * @param equipConfig 
     * @param itemConfig 
     */
    private initLeftComEquipNode(
        active: boolean,
        equip: Equip,
        equipConfig: CDEquipment,
        itemConfig: CDItem
    ): void {

        const leftNode = NodeUtils.getChildByName(this.prefabNode, 'page_com');
        leftNode.active = this.selectedPageIndex <= E_ReforgePage.Extract;
        if (!leftNode.activeInHierarchy) {
            return;
        }

        const type = NodeUtils.getChildByName(leftNode, 'type_name').getComponent(cc.Label);
        const name = NodeUtils.getChildByName(leftNode, 'equip_name').getComponent(cc.Label);
        const level = NodeUtils.getChildByName(leftNode, 'equip_level').getComponent(cc.Label);
        const icon = NodeUtils.getChildByName(leftNode, 'current_icon');
        let sp = icon.getChildByName('sp') as Spine;
        if (!sp) {
            Spine.createAsync('zhuangbeisaoguang/zhuangbeisaoguang', (sp: Spine) => {
                if (!sp) {
                    return;
                }
                sp.name = 'sp';
                icon.addChild(sp);
            }, icon);
        }
        type.node.active = active;
        name.node.active = active;
        level.node.active = active;
        icon.active = active;

        if (!active) {
            return;
        }

        type.string = QualityUtils.getQualityDesc(equip.quality) + ' ' + WndDescUtils.getPosDesc(equipConfig.group);
        name.string = LanguageUtils.getV(itemConfig.name);
        name.node.color = QualityUtils.getQualityColor(equip.quality);
        level.string = 'Lv.' + equip.level;
        ComItemNodeUtils.updateInfo(E_ItemType.Equip, equip.equipId, icon, null, -1);
    }


    /**
     * 初始化各个界面
     * @param active 
     * @param equip 
     * @param equipConfig 
     * @param levelConfig 
     * @param strengthenConfig 
     */
    private initPageNode(
        active: boolean,
        equip: Equip,
        equipConfig: CDEquipment,
        levelConfig: CDEquipmentLevel,
        strengthenConfig: CDEquipmentStrengthen
    ): void {
        const pageNode = NodeUtils.getChildByName(this.prefabNode, 'tab_layers').children[this.selectedPageIndex];
        switch (this.selectedPageIndex) {
            case E_ReforgePage.Reforge:
                {
                    const list = NodeUtils.getChildByName(pageNode, 'attr_list');
                    list.active = active;
                    if (active) {
                        this.initReforge(pageNode, equip, equipConfig, levelConfig);
                    }
                }
                break;

            case E_ReforgePage.Recast:
                {
                    const list = NodeUtils.getChildByName(pageNode, 'attr_list');
                    list.active = active;
                    if (active) {
                        this.initRecast(pageNode, equip, equipConfig, levelConfig);
                    }
                }
                break;

            case E_ReforgePage.Strengthen:
                {
                    const list = NodeUtils.getChildByName(pageNode, 'attr_list');
                    list.active = active;
                    if (active) {
                        this.initStrength(pageNode, equip, equipConfig, levelConfig);
                    }
                }
                break;

            case E_ReforgePage.Extract:
                {
                    const content = NodeUtils.getChildByName(pageNode, 'content');
                    content.active = active;
                    if (active) {
                        this.initExtract(pageNode, equip, equipConfig, levelConfig);
                    }
                }
                break;

            case E_ReforgePage.Trans:
                {
                    const content = NodeUtils.getChildByName(pageNode, 'content');
                    content.active = active;
                    if (active) {
                        this.initChange(pageNode, equip, equipConfig, levelConfig);
                    }
                }
                break;

            case E_ReforgePage.Levelup:
                {
                    const content = NodeUtils.getChildByName(pageNode, 'content');
                    content.active = this.levelUpEquipIDList.length > 0;
                    if (content.active) {
                        this.initLevelUp(pageNode);
                    }
                }
                break;

            default:
                break;
        }
    }


    /**
     * 初始化消耗
     * @param active 
     * @param equip 
     * @param equipConfig 
     * @param levelConfig 
     * @param strengthenConfig 
     * @returns 
     */
    protected initConsume(
        active: boolean,
        equip: Equip,
        equipConfig: CDEquipment,
        levelConfig: CDEquipmentLevel,
        strengthenConfig: CDEquipmentStrengthen
    ): void {

        //确定按钮
        const btn_confirm = NodeUtils.getChildByName(this.prefabNode, 'btn_confirm');
        btn_confirm.active = active && this.selectedPageIndex <= E_ReforgePage.Extract;

        //消耗信息
        const consumeNode = NodeUtils.getChildByName(this.prefabNode, 'confirm_consume');
        consumeNode.active = false;
        if (active) {
            const widget = consumeNode.getComponent(cc.Widget);
            consumeNode.active = active;
            if (widget) {
                if (this.selectedPageIndex <= E_ReforgePage.Extract) {
                    let wp = btn_confirm.parent.convertToWorldSpaceAR(cc.v2(btn_confirm.x, btn_confirm.y));
                    let lp = consumeNode.parent.convertToNodeSpaceAR(wp);
                    consumeNode.x = lp.x - 160;
                    consumeNode.y = lp.y;
                }
                else {
                    const changeLayer = NodeUtils.getChildByName(this.prefabNode, 'layer_change ');
                    const changeBtn = NodeUtils.getChildByName(changeLayer, 'btn_change');
                    let wp = changeBtn.parent.convertToWorldSpaceAR(cc.v2(changeBtn.x, changeBtn.y));
                    let lp = consumeNode.parent.convertToNodeSpaceAR(wp);
                    consumeNode.x = lp.x;
                    consumeNode.y = lp.y + 50;
                }
            }

        }

        IAsync.offCaller(consumeNode);

        if (!active) {
            return;
        }

        let consumeItemID = 0;
        let consumeItemNum = 0;

        switch (this.selectedPageIndex) {
            case E_ReforgePage.Reforge:
                {
                    consumeItemID = levelConfig.reforgeCostItem;
                    consumeItemNum = levelConfig.reforgeCostNum;
                }
                break;

            case E_ReforgePage.Recast:
                {
                    consumeItemID = levelConfig.recastCostItem;
                    consumeItemNum = levelConfig.recastCostNum;
                }
                break;

            case E_ReforgePage.Strengthen:
                {
                    consumeItemID = strengthenConfig.costItem;
                    consumeItemNum = SDEquip.getEquipStrengthCostNum(strengthenConfig, levelConfig);
                }
                break;

            case E_ReforgePage.Extract:
                {
                    consumeItemID = equipConfig.extractCostItem;
                    consumeItemNum = equipConfig.extractCosNum;
                }
                break;

            case E_ReforgePage.Trans:
                {
                    const changeConfig = CDEquipmentChange.getData(equip.level);
                    if (changeConfig) {
                        consumeItemID = changeConfig.costItem;
                        consumeItemNum = changeConfig.costNum;
                    }
                }
                break;

            case E_ReforgePage.Levelup:
                if (this.levelUpEquipIDList.length > 0) {
                    equip = MyServer.sdPlayer.equipManager.getEquip(this.levelUpEquipIDList[0]);
                    levelConfig = SDEquip.getLevelConfig(equip);
                    const upgradeConfig = CDEquipmentUpgrade.getData(levelConfig.level);
                    if (upgradeConfig) {
                        consumeItemID = upgradeConfig.costItem;
                        consumeItemNum = upgradeConfig.costNum;
                    }
                }
                break;

            default:
                break;
        }

        if (this.selectedPageIndex <= E_ReforgePage.Extract) {
            do {
                if (consumeItemID === 0) {
                    consumeNode.active = false;
                    btn_confirm.gray = true;
                    break;
                }

                //已经强化到最高级
                if (this.selectedPageIndex === E_ReforgePage.Strengthen
                    && levelConfig.maxStrengthenLevel <= equip.streng) {
                    consumeNode.active = false;
                    btn_confirm.gray = true;
                    break;
                }

                //不能萃取
                if (this.selectedPageIndex === E_ReforgePage.Extract) {
                    if (!SDEquip.isCanExtract(MyServer.sdPlayer, this.selectedLeftCommonEquipID)) {
                        btn_confirm.gray = true;
                        break;
                    }
                }

                this.checkConsumeNode(consumeNode, consumeItemID, consumeItemNum, (enough: boolean) => {
                    btn_confirm.gray = !enough;
                });
            }
            while (false);
        }
        else if (this.selectedPageIndex === E_ReforgePage.Trans) {
            const btn = NodeUtils.getChildByName(this.prefabNode, 'btn_change');
            do {
                if (consumeItemID === 0 || consumeItemNum === 0) {
                    consumeNode.active = false;
                    btn.gray = true;
                    break;
                }

                const c = SDEquip.isCanChange(MyServer.sdPlayer, this.selectedLeftCommonEquipID, false);
                if (0 !== c) {
                    btn.gray = true;
                    if (c > 0) {
                        consumeNode.active = false;
                    }
                    break;
                }

                this.checkConsumeNode(consumeNode, consumeItemID, consumeItemNum, (enough: boolean) => {
                    btn.gray = !enough;
                });
            }
            while (false);
        }
        else if (this.selectedPageIndex === E_ReforgePage.Levelup) {
            const btn = NodeUtils.getChildByName(this.prefabNode, 'btn_levelup2');
            do {
                // if (consumeItemID === 0) {
                //     confirm_consume.active = false;
                //     btn.gray = true;
                //     break;
                // }

                const c = SDEquip.isCanLevelUpList(MyServer.sdPlayer, this.levelUpEquipIDList, null, false);
                if (0 !== c) {
                    if (c > 0) {
                        consumeNode.active = false;
                    }
                    btn.gray = true;
                    break;
                }

                this.checkConsumeNode(consumeNode, consumeItemID, consumeItemNum, (enough: boolean) => {
                    btn.gray = !enough;
                });
            }
            while (false);
        }
    }


    /**
     * 消耗显示
     * @param node 
     * @param consumeItemID 
     * @param consumeItemNum 
     * @param cb 
     */
    private checkConsumeNode(node: cc.Node, consumeItemID: number, consumeItemNum: number, cb: (enough: boolean) => void): void {
        const iconSf = NodeUtils.getChildByName(node, 'confirm_icon');
        const numL = NodeUtils.getChildByName(node, 'confirm_num').getComponent(cc.Label);

        const update = () => {
            const itemNum = MyServer.sdPlayer.getItemNum(consumeItemID);
            numL.string = StringUtils.getBigNumberShow(consumeItemNum) + '/' + StringUtils.getBigNumberShow(itemNum);
            numL.node.color = consumeItemNum <= itemNum ? cc.Color.WHITE : cc.Color.RED;
            cb(consumeItemNum <= itemNum);
        };

        ComItemNodeUtils.loadItemIconRes(iconSf, consumeItemID);

        update();
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), node, (id: number) => {
            if (id === consumeItemID) {
                update();
            }
        });
    }


    /**
     * 进阶
     * @param node 
     */
    protected initLevelUp(node: cc.Node): void {

        let selLevel = 0;

        //显示
        {
            const iconBg = NodeUtils.getChildByName(node, 'icon_bg');
            const chs = iconBg.children;

            const ks = this.levelUpEquipIDMap.getKeys();
            const vs = this.levelUpEquipIDMap.getValues();

            for (let i = 0, len = chs.length; i < len; i++) {
                const icon = chs[i].children[0];
                const level = chs[i].children[1];

                const idx = vs.indexOf(i + 1);
                const equipID = idx >= 0 ? ks[idx] : 0;

                if (equipID > 0) {
                    const equip = MyServer.sdPlayer.equipManager.getEquip(equipID);
                    selLevel = equip.level;

                    //等级
                    {
                        level.active = true;
                        level.getComponent(cc.Label).string = 'Lv.' + equip.level;
                    }

                    //icon
                    {
                        icon.active = true;
                        if (icon.childrenCount === 0) {
                            Loader.loadRes('prefabs/ui/wupinkuang_01', cc.Prefab, (err: any, res: cc.Prefab) => {
                                if (ApiUtils.isDestroyed(icon)) {
                                    return;
                                }
                                if (icon.childrenCount > 0) {
                                    return;
                                }
                                const node = NodeUtils.instantiate(res);
                                node.x = 0;
                                node.y = 0;
                                node.zIndex = 1;
                                icon.addChild(node);
                                ComItemNodeUtils.updateInfo(E_ItemType.Equip, equipID, icon.children[0], LEVEL_UP_CLICK_EVENT_ID);
                            });
                        }
                        else {
                            ComItemNodeUtils.updateInfo(E_ItemType.Equip, equipID, icon.children[0], LEVEL_UP_CLICK_EVENT_ID);
                        }
                    }
                }
                else {
                    icon.active = false;
                    level.active = false;
                }
            }
        }

        //概率
        {
            const rateBg = NodeUtils.getChildByName(node, 'rate_bg');
            rateBg.active = false;
            if (this.levelUpEquipIDList.length >= 2) {
                const upgradeConfig = CDEquipmentUpgrade.getData(selLevel);
                if (upgradeConfig) {
                    const rate: number = upgradeConfig.getAttr(E_CDEquipmentUpgrade.successRate_2 + (this.levelUpEquipIDList.length - 2));
                    rateBg.children[1].getComponent(cc.Label).string = rate + '%';
                    rateBg.active = true;
                }
            }
        }

        //进阶按键响应
        {
            const btnLevelup = NodeUtils.getChildByName(node, 'btn_levelup2');
            if (btnLevelup && !btnLevelup.getComponent(cc.Button)) {
                Button.removeDefaultListener(btnLevelup);
                const outInfo: number[] = [];
                Button.addDefaultListener(btnLevelup, () => {
                    const c = SDEquip.isCanLevelUpList(MyServer.sdPlayer, this.levelUpEquipIDList, outInfo, false);
                    if (c !== 0) {
                        this.addLevelUpTip(c, outInfo[0]);
                        return;
                    }
                    IAsync.on(Proto.reqEquipLevelup(this.levelUpEquipIDList), btnLevelup, (code: number, drop: string, success: boolean) => {
                        if (0 === code) {
                            if (!success) {
                                SuspendTip.add('很遗憾，进阶失败了！');
                            }
                            AudioMgr.play('equip_shengji', null, false, E_Consts.EFFGROUP);
                        }
                        else if (code > 0) {
                            this.addLevelUpTip(code, outInfo[0]);
                        }
                        return true;
                    });
                });
            }
        }
    }


    /**
     * 进阶提示
     * @param code 
     */
    private addLevelUpTip(code: number, equipID: number): void {
        if (code > 0) {
            switch (code) {
                case 1:
                    SuspendTip.add('品质不足');
                    break;

                case 2:
                    SuspendTip.add('等级不足');
                    break;

                case 3:
                    SuspendTip.add('品质不一致');
                    break;

                case 4:
                    SuspendTip.add('等级不一致');
                    break;

                case 5:
                    if (this.levelUpEquipIDList && !ApiUtils.isDestroyed(this)) {
                        SuspendTip.add('最多只能选择' + this.levelUpEquipIDList.length + '件装备');
                    }
                    else {
                        // SuspendTip.add('可选装备数量已达上限');
                    }
                    break;

                case 6:
                    SuspendTip.add('穿戴中');
                    break;

                case 7:
                    SuspendTip.add('两件以上装备才能进阶');
                    break;
            }
        }
        if (code < 0) {
            ProtoComTip.addComTip(code, equipID);
        }
    }


    /**
     * 转化
     * @param node 
     * @param equip 
     * @param config 
     * @param levelConfig 
     */
    protected initChange(node: cc.Node, equip: Equip, config: CDEquipment, itemConfig: CDEquipmentLevel): void {
        const selEquip = NodeUtils.getChildByName(node, 'sel_equip');
        const btnChange = NodeUtils.getChildByName(node, 'btn_change');

        selEquip.active = equip !== null;
        btnChange.active = selEquip.active;

        if (selEquip.active) {
            const icon = NodeUtils.getChildByName(selEquip, 'icon');
            ComItemNodeUtils.updateInfo(E_ItemType.Equip, equip.equipId, icon, null, 0);

            const descBg = NodeUtils.getChildByName(selEquip, 'desc_bg');
            if (descBg) {
                const namev = NodeUtils.getChildByName(descBg, 'namev').getComponent(cc.Label);
                const qualityv = NodeUtils.getChildByName(descBg, 'qualityv').getComponent(cc.Label);
                const levelv = NodeUtils.getChildByName(descBg, 'levelv').getComponent(cc.Label);

                const itemConfig = SDEquip.getItemConfig(equip);

                namev.node.color = QualityUtils.getQualityColor(equip.quality);
                namev.string = LanguageUtils.getV(itemConfig.name);
                qualityv.string = QualityUtils.getQualityDesc(equip.quality) + ' ' + WndDescUtils.getPosDesc(config.group);
                levelv.string = 'Lv.' + equip.level;
            }
        }

        Button.removeDefaultListener(btnChange);

        if (btnChange.active) {
            const equipID = equip.equipId;
            Button.addDefaultListener(btnChange, () => {
                const c = SDEquip.isCanChange(MyServer.sdPlayer, equipID, true);
                if (c !== 0) {
                    this.addChangeTip(c, equipID);
                    return;
                }
                IAsync.on(Proto.reqEquipChange(equipID), btnChange, (code: number, drop: string) => {
                    if (0 === code) {
                        if (drop) {
                            let json: any;
                            try {
                                json = JSON.parse(drop);
                                const equiIDs: number[] = json[0];
                                if (equiIDs && equiIDs.length > 0) {
                                    const newID = equiIDs[0];   //新装备
                                    //TODO 播放动画
                                }
                            }
                            catch (e) {
                            }
                            AudioMgr.play('equip_shengji', null, false, E_Consts.EFFGROUP);
                        }
                    }
                    else if (code > 0) {
                        this.addChangeTip(code, equipID);
                    }
                    return true;
                });
            });
        }
    }


    /**
     * 转化提示
     * @param code 
     */
    private addChangeTip(code: number, equipID: number): void {
        if (code > 0) {
            switch (code) {
                case 1:
                    SuspendTip.add('品质不足');
                    break;

                case 2:
                    SuspendTip.add('等级不足');
                    break;
            }
        }
        else {
            switch (code) {
                case E_MsgCode.ItemNotEnough:
                    {
                        const equip = MyServer.sdPlayer.equipManager.getEquip(equipID);
                        const changeConfig = CDEquipmentChange.getData(equip.level);
                        const costItemID = changeConfig.costItem;
                        ProtoComTip.addComTip(code, costItemID);
                    }
                    break;

                case E_MsgCode.EquipChangeConfigNotFind:
                    SuspendTip.add('未找到装备进阶配置');
                    break;

                default:
                    ProtoComTip.addComTip(code, equipID);
                    break;
            }
        }
    }


    /**
     * 重铸
     * @param node 
     * @param equip 
     * @param config 
     * @param levelConfig 
     */
    protected initReforge(node: cc.Node, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel): void {
        const prefab = NodeUtils.getChildByName(node, 'bg');
        const levelAddCoef = SDEquip.getLevelAddCoef(equip);
        const strengthAddCoef = SDEquip.getStrengthenAddCoef(equip);
        const mainConfig = CDEquipmentRMath.getData(config.primeRMath);
        const randomConfig = CDEquipmentRMath.getData(config.randomRMath);
        const attr_list = prefab.parent;

        {
            const cs = attr_list.children;
            for (let i = 0, len = cs.length; i < len; i++) {
                cs[i].active = false;
            }
        }

        let count = 1;

        const createAttr = (k: E_GameBaseAttr, v: number, isMain: boolean, strengthAddCoef: number) => {
            let attr: cc.Node = attr_list.children[count++];
            if (attr) {
                attr.active = true;
            }
            else {
                attr = NodeUtils.instantiate(prefab);
                attr_list.addChild(attr);
            }

            const title = NodeUtils.getChildByName(attr, 'title').getComponent(cc.Label);
            title.string = WndDescUtils.getAttrDesc(k);

            //值
            const attrv = NodeUtils.getChildByName(attr, 'attr_value').getComponent(cc.RichText);
            const fv = SDEquip.getAttrByValue(v, levelAddCoef, strengthAddCoef);
            const nums = SDEquip.getRMathRandomList(isMain ? mainConfig : randomConfig, k);
            const minv = SDEquip.getAttrByValue(nums[0], levelAddCoef, strengthAddCoef);
            const maxv = SDEquip.getAttrByValue(nums[1], levelAddCoef, strengthAddCoef);
            attrv.string = fv + ' ( ' + minv + ' - ' + maxv + ' )';

            //进度条
            const bar = NodeUtils.getChildByName(attr, 'bar');
            bar.width = attr.width * MathUtils.clamp(fv / maxv);
        };

        const createMap = (ks: number[], vs: number[], isMain: boolean, strengthAddCoef: number) => {
            for (let i = 0, len = ks.length; i < len; i++) {
                createAttr(ks[i], vs[i], isMain, strengthAddCoef);
            }
        };

        createMap(equip.getMainAttributeKeys(), equip.getMainAttributeValues(), true, strengthAddCoef);
        createMap(equip.getRandomAttributeKeys(), equip.getRandomAttributeValues(), false, strengthAddCoef);

        //动态调整大小
        {
            const layout = attr_list.getComponent(cc.Layout);
            const maxy = (1 - node.anchorY) * node.height;
            const miny = attr_list.y - (layout.spacingY + prefab.height) * (count - 1) - 26; //26是预留的九宫格高
            // const minHeight = 270;
            const height = maxy - miny;
            const dy = (height - node.height) / 2;
            node.height = height;
            node.y = node.y + maxy - (1 - node.anchorY) * height;

            //位移
            const cs = node.children;
            for (let i = 0, len = cs.length; i < len; i++) {
                cs[i].y += dy;
            }
        }
    }


    /**
    * 洗练
    * @param node 
    * @param equip 
    * @param config 
    * @param levelConfig 
    */
    protected initRecast(node: cc.Node, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel): void {
        this.initReforge(node, equip, config, levelConfig);
    }


    /**
     * 强化
     * @param node 
     * @param equip 
     * @param config 
     * @param levelConfig 
     */
    protected initStrength(node: cc.Node, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel): void {
        const prefab = NodeUtils.getChildByName(node, 'bg');
        const levelAddCoef = SDEquip.getLevelAddCoef(equip);
        const strength = SDEquip.getStrengthConfigID(equip); //
        const nextStrength = strength < levelConfig.maxStrengthenLevel ? (strength + 1) : strength;
        const strengthAddCoef = SDEquip.getStrengthenAddCoef(strength);
        const nextStrengthAddCoef = SDEquip.getStrengthenAddCoef(nextStrength); //用下一强化等级的

        const attr_list = prefab.parent;
        const list_out = attr_list.parent;

        {
            const cs = attr_list.children;
            for (let i = 0, len = cs.length; i < len; i++) {
                cs[i].active = false;
            }
        }

        let count = 1;

        const createAttr = (k: E_GameBaseAttr, v: number, isMain: boolean) => {
            let attr = attr_list.children[count];
            if (attr) {
                attr.active = true;
            }
            else {
                attr = NodeUtils.instantiate(prefab);
                attr_list.addChild(attr);
            }

            count++;

            const title = NodeUtils.getChildByName(attr, 'title').getComponent(cc.Label);
            title.string = WndDescUtils.getAttrDesc(k);

            //值
            const attrv = NodeUtils.getChildByName(attr, 'attr_value').getComponent(cc.Label);
            attrv.string = SDEquip.getAttrByValue(v, levelAddCoef, strengthAddCoef) + '';

            //范围
            const list = NodeUtils.getChildByName(attr, 'list').getComponent(cc.Label);
            list.string = SDEquip.getAttrByValue(v, levelAddCoef, nextStrengthAddCoef) + '';
        };

        const createMap = (ks: number[], vs: number[], isMain: boolean) => {
            for (let i = 0, len = ks.length; i < len; i++) {
                createAttr(ks[i], vs[i], isMain);
            }
        };

        createMap(equip.getMainAttributeKeys(), equip.getMainAttributeValues(), true);
        createMap(equip.getRandomAttributeKeys(), equip.getRandomAttributeValues(), false);

        //成功失败概率
        {
            const rate_title = NodeUtils.getChildByName(list_out, 'rate_title');
            const rate_content = NodeUtils.getChildByName(list_out, 'rate_content');
            if (nextStrength === strength) {
                rate_content.active = false;
                rate_title.active = false;
            }
            else {
                rate_title.active = true;
                rate_content.active = true;
                const success_rate = NodeUtils.getChildByName(rate_content, 'success_rate').getComponent(cc.Label);
                const faild_rate = NodeUtils.getChildByName(rate_content, 'faild_rate').getComponent(cc.Label);
                const strengthConfig = CDEquipmentStrengthen.getData(strength);

                let upgradeRate = 0;
                if (strengthConfig.upgradeRate.length >= 2) {
                    upgradeRate = Math.floor((strengthConfig.upgradeRate[1] - strengthConfig.upgradeRate[0]) / 100);
                }
                success_rate.string = upgradeRate + '%';
                faild_rate.string = (100 - upgradeRate) + '%';
            }
        }

        //动态调整大小
        {
            const layoutNode = list_out;
            const layout = layoutNode.getComponent(cc.Layout);
            const maxy = (1 - node.anchorY) * node.height;
            let miny = layoutNode.y - (layout.spacingY + prefab.height) * (count - 1) - 10; //26是预留的九宫格高

            if (nextStrength !== strength) {
                const lcs = layoutNode.children;
                miny -= lcs[lcs.length - 1].height + lcs[lcs.length - 2].height;
            }

            const height = maxy - miny;
            const dy = (height - node.height) / 2;
            node.height = height;
            node.y = node.y + maxy - (1 - node.anchorY) * height;

            //位移
            const cs = node.children;
            for (let i = 0, len = cs.length; i < len; i++) {
                cs[i].y += dy;
            }
        }
    }


    /**
     * 萃取
     * @param node 
     * @param equip 
     * @param config 
     * @param levelConfig 
     * @returns 
     */
    protected initExtract(node: cc.Node, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel): void {
        const contentNode = NodeUtils.getChildByName(node, 'content').getComponent(cc.RichText);
        if (config.runeID === 0) {
            contentNode.string = '当前装备无法萃取，没有可生成的符文！';
            return;
        }

        const runeConfig = CDEquipmentRune.getData(config.runeID);
        let content: string = null;

        if (runeConfig.skill > 0) {
            const skillConfig = CDSkill.getData(runeConfig.skill);
            if (skillConfig) {
                content = content ? (content + '\n') : '';
                content += WndDescUtils.getEquipSkillDesc(equip, skillConfig);
            }
            else {
                console.error('can not find CDSkill with id = ' + runeConfig.skill + ' in rune config where id = ' + runeConfig.id);
            }
        }
        if (runeConfig.equipment > 0) {
            const itemConfig = CDItem.getData(runeConfig.equipment);
            if (itemConfig) {
                content = content ? (content + '\n') : '';
                content += '可以替代' + LanguageUtils.getV(itemConfig.name) + '的效果';
            }
        }

        do {
            if (MyServer.sdPlayer.getItemNum(config.runeID) !== 0) {
                content = content ? (content + '\n') : '';
                content += ColorUtils.addRichTextColor('符文已存在！', cc.Color.RED);
                break;
            }

            const itemConfig = SDEquip.getItemConfig(equip);
            const targetQuality = CDEquipmentGlobal.getData(E_EquipGlobal.ExtractQuality).value;
            if (itemConfig.color < targetQuality) {
                content = content ? (content + '\n') : '';
                content += ColorUtils.addRichTextColor('当前装备无法萃取，品质未达到' + QualityUtils.getQualityDesc(targetQuality) + '！', cc.Color.RED);
                break;
            }

            const targetLevel = CDEquipmentGlobal.getData(E_EquipGlobal.ExtractMaxLevel).value;
            if (equip.level < targetLevel) {
                content = content ? (content + '\n') : '';
                content += ColorUtils.addRichTextColor('当前装备无法萃取，等级未达到' + targetLevel + '级！', cc.Color.RED);
                break;
            }
        }
        while (false);

        contentNode.string = content;
    }


    /**
     * 点击了按钮
     */
    protected clickConfirmBtn(): void {
        const id = this.selectedLeftCommonEquipID;
        const pidx = this.selectedPageIndex;
        const icon = NodeUtils.getChildByName(this.prefabNode, 'current_icon');
        let sp = icon.getChildByName('sp') as Spine;
        let playSp = () => {
            if (sp) {
                sp.play('zhuangbeisaoguang', false, 1, true);
            }
        }
        switch (pidx) {

            case E_ReforgePage.Recast:
                {
                    IAsync.on(Proto.reqEquipRecast(id), this, (code: number, eid: number) => {
                        if (0 === code) {
                            if (pidx === this.selectedPageIndex && eid === id) {
                                playSp();
                                SuspendTip.add('恭喜您，洗练成功！');
                                AudioMgr.play('equip_shengji', null, false, E_Consts.EFFGROUP);
                            }
                            if (id === this.selectedLeftCommonEquipID) {
                                this.selectLeftComEquip(id);
                            }
                        }
                        return true;
                    });
                }
                break;

            case E_ReforgePage.Reforge:
                {
                    IAsync.on(Proto.reqEquipReforge(id), this, (code: number, eid: number) => {
                        if (0 === code) {
                            if (pidx === this.selectedPageIndex && eid === id) {
                                playSp();
                                SuspendTip.add('恭喜您，重铸成功！');
                                AudioMgr.play('equip_shengji', null, false, E_Consts.EFFGROUP);
                            }
                            if (id === this.selectedLeftCommonEquipID) {
                                this.selectLeftComEquip(id);
                            }
                        }
                        return true;
                    });
                }
                break;

            case E_ReforgePage.Strengthen:
                {
                    IAsync.on(Proto.reqEquipStrengthen(id), this, (code: number, eid: number, nv: number, ov: number) => {
                        if (0 === code) {
                            if (pidx === this.selectedPageIndex && id === eid) {
                                if (nv > ov) {
                                    playSp();
                                    SuspendTip.add('恭喜您，强化成功到' + nv + '级');
                                    AudioMgr.play('equip_shengji', null, false, E_Consts.EFFGROUP);
                                    this.selectLeftComEquip(id);
                                }
                                else if (nv < ov) {
                                    SuspendTip.add('强化失败，掉到' + nv + '级');
                                }
                                else {
                                    playSp();
                                    AudioMgr.play('equip_shengji', null, false, E_Consts.EFFGROUP);
                                    SuspendTip.add('强化成功，保留' + nv + '级');
                                }
                            }
                        }
                        else if (code > 0) {
                            SuspendTip.add('强化失败，等级已达最高' + (eid as any).lvx + '级');
                        }
                        return true;
                    });
                }
                break;

            case E_ReforgePage.Extract:
                {
                    IAsync.on(Proto.reqEquipExtract(id), this, (code: number, eid: number) => {
                        if (0 === code) {
                            if (pidx === this.selectedPageIndex && id === eid) {
                                this.ctrl.updateAll();
                                playSp();
                                SuspendTip.add('恭喜您，萃取成功');
                                AudioMgr.play('equip_shengji', null, false, E_Consts.EFFGROUP);
                                this.selectLeftComEquip(-1);
                            }
                        }
                        else {
                            switch (code) {
                                case 1:
                                    SuspendTip.add('萃取失败，品质不足'); //msg.i, msg.need
                                    break;
                                case 2:
                                    SuspendTip.add('萃取失败，等级不足'); //msg.i, msg.need
                                    break;
                                case 3:
                                    SuspendTip.add('萃取失败，没有符文可萃取');
                                    break;
                                case 4:
                                    SuspendTip.add('萃取失败，符文已存在'); //msg.i
                                    break;
                                default:
                                    break;
                            }
                        }
                        return true;
                    });
                }
                break;

            default:
                break;
        }
    }


    /**
     * 点击排序按钮
     */
    protected clickSortBtn(): void {
        IAsync.dispatch(SORT_EVENT_ID, true);
    }


    /**
     * 分解装备
     */
    protected smeltEquip(): void {
        const ids = [];
        for (let i = 0; i < this.smeltIDs.length; i++) {
            ids[i] = this.smeltIDs[i];
        }
        IAsync.on(Proto.reqEquipSmelt(ids), this, (code: number, drop: string) => {
            if (code === 0) {
                WndGetReward.open(drop);
                // SuspendTip.add('分解成功！');
            }
            return true;
        });
    }
}

