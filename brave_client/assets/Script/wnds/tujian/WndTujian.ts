import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDPet } from "../../data/excel/CDPet";
import { MyServer } from "../../data/MyServer";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { ComViewTabBtns } from "../com/layers/ComViewTabBtns";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndIconUtils } from "../utils/WndIconUtils";
import { QualityUtils } from "../../utils/QualityUtils";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { WndEquipPossible } from "../equip/detail/WndEquipPossible";
import { E_HandBookGroup } from "../../data/defs/hand_book/E_HandBookGroup";
import { E_HandBookStatus } from "../../data/defs/hand_book/E_HandBookStatus";
import { SDPet } from "../../data/server/SDPet";
import { WndTujianPetDetail } from "./WndTujianPetDetail";
import { tujianTagType, WndTujianTool } from "./WndTujianTool";
import { CDHandBook } from "../../data/excel/CDHandBook";
import { CDUnit } from "../../data/excel/CDUnit";
import { ITimer } from "../../api/timer/ITimer";

/**更新怪物图鉴列表 */
const UPDATE_MONSTER_LIST = 'UPDATE_MONSTER_LIST';

/**更新列表红点 */
const UPDATE_TUJIAN_RED_PONIT = 'UPDATE_TUJIAN_RED_PONIT';

/**图鉴 */
export class WndTujian extends PrefabUIWnd {
    /**滚动容器列表 */
    private scrollViews: cc.Node[] = [];
    /**装备部位分类容器 */
    private scroll_group_equip: cc.Node = null;
    /**怪物部位分类容器 */
    private scroll_group_monster: cc.Node = null;
    /**装备部位列表 */
    private equipPositionList: cc.Node[] = [];
    /**怪物部位列表 */
    private monsterPositionList: cc.Node[] = [];
    /**点击装备部位标记 */
    private curClickEquipGroupTag: number = null;
    /**点击怪物部位标记 */
    private curClickMonsterGroupTag: number = null;
    /**部位名称 */
    private groupEquipName: string[] = [];
    private unlock_num: cc.Node;
    /**初始化 */
    public init(): void {
        this.loadUIPrefab('tujian/tuJian')
    }

    /**UI初始化 */
    protected initPrefabUI() {
        this.initDt();
        this.initUI();
    }

    //数据初始化
    private initDt() {
        for (let i = 0; i < E_HandBookGroup.EnumCount; ++i) {
            let language = LanguageUtils.getV(800 + i);
            this.groupEquipName.push(language);
        }
    }

    /**UI初始化 */
    private initUI() {
        //返回按钮
        let backBtn = NodeUtils.getChildByName(this.prefabUINode, 'btn_back');
        Button.addDefaultListener(backBtn, () => {
            this.close();
        })

        this.scroll_group_equip = NodeUtils.getChildByName(this.prefabUINode, 'scroll_group_equip');
        this.scroll_group_monster = NodeUtils.getChildByName(this.prefabUINode, 'scroll_group_monster');
        this.unlock_num = NodeUtils.getChildByName(this.prefabUINode, 'unlock_num');
        let title_lab = NodeUtils.getChildByName(this.prefabUINode, 'title_lab');
        title_lab.getComponent(cc.Label).string = LanguageUtils.getV(704);
        let tujian_geduan = NodeUtils.getChildByName(this.prefabUINode, 'tujian_geduan');
        let lockLb = NodeUtils.getChildByName(this.prefabUINode, 'lockLb');

        //页面切换按钮
        const TYPES = [tujianTagType.PET, tujianTagType.EQUIP, tujianTagType.MONSTER];
        this.scrollViews.length = TYPES.length;
        let view_tab_btns = NodeUtils.getChildByName(this.prefabUINode, 'view_tab_btns');
        let tabEventName = ComViewTabBtns.init(view_tab_btns, ['宠物', '装备', '怪物'], [813, 703, 814]);
        /**标签红点 */
        let updateState = () => {
            for (let i = 0; i < TYPES.length; ++i) {
                let tips = view_tab_btns.children[i].getChildByName('tipsNode');
                let isShow = WndTujianTool.isShowTagTips(TYPES[i]);
                tips.active = isShow;
            }
        }
        ITimer.frameLoop(10, this, updateState);
        //监听点击切换
        IAsync.on(tabEventName, this, (typeIdx: number) => {
            let curType = TYPES[typeIdx];
            this.scroll_group_equip.active = curType == tujianTagType.EQUIP;
            this.scroll_group_monster.active = curType == tujianTagType.MONSTER;
            lockLb.active = (curType == tujianTagType.PET || curType == tujianTagType.MONSTER)
            tujian_geduan.active = curType == tujianTagType.PET;

            if (!this.scrollViews[curType]) {
                this.createView(curType);
            }
            for (let i = 0; i < TYPES.length; i++) {
                if (this.scrollViews && this.scrollViews[i]) {
                    this.scrollViews[i].active = curType == TYPES[i];
                }
            }
            this.UpdateUnlockNums(curType);
        })
        IAsync.dispatch(tabEventName, 0);
    }


    /** 更新解锁数量信息*/
    private UpdateUnlockNums(type: number) {
        let count = 0;
        let countNum = (data: CDHandBook[]) => {
            for (let i = 0; i < data.length; ++i) {
                let state = MyServer.sdPlayer.handBook.getStatus(data[i].id);
                if (state !== E_HandBookStatus.Undo) {
                    count++;
                }
            }
        }
        if (type == tujianTagType.PET) {
            let bookData = WndTujianTool.getPetHandBookData();
            countNum(bookData);
            let ownNum = count;
            let total = bookData.length;
            this.unlock_num.getComponent(cc.Label).string = ownNum + '/' + total;
        } else if (type == tujianTagType.MONSTER) {
            let bookData = WndTujianTool.getBookDtByGroup(tujianTagType.MONSTER, this.curClickMonsterGroupTag + 1);
            countNum(bookData);
            let ownNum = count;
            let total = bookData.length;
            this.unlock_num.getComponent(cc.Label).string = ownNum + '/' + total;
        }
    }

    /**创建列表 */
    private createView(viewType: number) {
        switch (viewType) {
            case tujianTagType.PET: {
                this.initPetList();
                break;
            }
            case tujianTagType.EQUIP: {
                this.initEquipInfo(0);
                this.equip_group_btnList();
                break;
            }
            case tujianTagType.MONSTER: {
                this.initMonsterList(1);
                this.Monster_group_btnList();
                break;
            }
        }
    }

    /**初始化怪物列表 */
    private initMonsterList(group: number) {
        let scrollView = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_monster');
        this.scrollViews[2] = scrollView;
        let item = NodeUtils.getChildByName(this.prefabUINode, 'petIcon');
        const idList = [];
        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = null;
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        }
        const updateCell = (type: any, bookID: number, cell: cc.Node) => {
            this.initMonsterInfo(bookID, cell);
        }
        //滚动容器
        let scrollCtr = ScrollViewUtils.createCells(
            scrollView, item, getCellTypeID, updateCell, true,
            { rowColSize: 4, cellDx: 10, cellDy: 10, paddingTop: 0 }
        );
        WndTujianTool.fullMonsterData(idList, group);

        IAsync.on(UPDATE_MONSTER_LIST, this, (group: number) => {
            idList.length = 0;
            WndTujianTool.fullMonsterData(idList, group);
            //更新总量
            scrollCtr.resetCapacity(idList.length);
            scrollCtr.updateAll();
        })

        //更新总量
        scrollCtr.resetCapacity(idList.length);

    }

    /**初始化宠物列表 */
    private initPetList() {
        let scrollView = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_pet');
        this.scrollViews[0] = scrollView;
        let item = NodeUtils.getChildByName(this.prefabUINode, 'petIcon');
        const typeList = [];
        const idList = [];
        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = typeList[idx];
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        }
        const updateCell = (type: any, id: number, cell: cc.Node) => {
            this.initPetInfo(type, id, cell);
        }
        //滚动容器
        let scrollCtr = ScrollViewUtils.createCells(
            scrollView, item, getCellTypeID, updateCell, true,
            { rowColSize: 4, cellDx: 10, cellDy: 10, paddingTop: 0 }
        );
        WndTujianTool.fullPetData(typeList, idList);
        //更新总量
        scrollCtr.resetCapacity(idList.length);
    }

    /**初始化怪物分组*/
    private Monster_group_btnList() {
        let getGroupMonsterFramesName = WndTujianTool.getGroupMonsterFramesName();
        /**分组高亮 */
        let updateHighLight = (idx: number) => {
            this.curClickMonsterGroupTag = idx;
            for (let i = 0; i < this.monsterPositionList.length; ++i) {
                if (idx == i) {
                    Loader.loadDynamicSprite(this.monsterPositionList[i], 'images/tujian/' + getGroupMonsterFramesName[i] + '_l');

                } else {
                    Loader.loadDynamicSprite(this.monsterPositionList[i], 'images/tujian/' + getGroupMonsterFramesName[i]);
                }
            }
        }
        /**是否显示红点 */
        let isShowTips = (group: number): boolean => {
            let data = WndTujianTool.getBookDtByGroup(tujianTagType.MONSTER, group);
            for (let k = 0; k < data.length; ++k) {
                let bookId = data[k].id;
                let state = MyServer.sdPlayer.handBook.getStatus(bookId);
                if (state === E_HandBookStatus.Doing) {
                    return true;
                }
            }
            return false;
        }
        for (let i = 0; i < getGroupMonsterFramesName.length; ++i) {
            let btn_item = NodeUtils.getChildByName(this.prefabUINode, 'btn_item');
            let cloneItem = NodeUtils.instantiate(btn_item);
            let content = NodeUtils.getChildByName(this.scroll_group_monster, 'content');
            cloneItem.parent = content;
            cloneItem.active = true;
            this.monsterPositionList.push(cloneItem);
            Loader.loadDynamicSprite(cloneItem, 'images/tujian/' + getGroupMonsterFramesName[i])
            let updateRed = () => {
                let group = i + 1;
                cloneItem.getChildByName('tipsNode').active = isShowTips(group);
            }
            updateRed();
            IAsync.on(UPDATE_TUJIAN_RED_PONIT, cloneItem, updateRed);
            Button.addDefaultListener(cloneItem, () => {
                if (this.curClickMonsterGroupTag === i) {
                    return;
                }
                updateHighLight(i);
                let group = i + 1;
                this.UpdateUnlockNums(tujianTagType.MONSTER);
                IAsync.dispatch(UPDATE_MONSTER_LIST, group);
            })
        }
        updateHighLight(0);
    }



    /**设置怪物信息
     * 
     * @param bookID 图鉴ID
     * @param cell 
     */
    private initMonsterInfo(bookID: number, cell: cc.Node) {
        let config = CDHandBook.getData(bookID);
        let monsterID = config.itemid;
        let monsterData = CDUnit.getData(monsterID);
        //是否激活
        let bookState = MyServer.sdPlayer.handBook.getStatus(bookID);


        let unlockNode = NodeUtils.getChildByName(cell, 'unlockNode');
        let mask = NodeUtils.getChildByName(cell, 'mask');
        let icon = NodeUtils.getChildByName(cell, 'icon');
        icon.scale = 1;
        let iconUnlock = NodeUtils.getChildByName(cell, 'iconUnlock');

        Loader.loadDynamicSprite(icon, WndIconUtils.getMosterHeadIcon(monsterID));
        Loader.loadDynamicSprite(iconUnlock, WndIconUtils.getMosterHeadIcon(monsterID));
        mask.active = bookState == E_HandBookStatus.Undo;
        unlockNode.active = bookState !== E_HandBookStatus.Undo;
        icon.color = cc.Color.BLACK;
        icon.active = bookState == E_HandBookStatus.Undo;
        if (unlockNode.active) {
            let name = NodeUtils.getChildByName(cell, 'name');
            let rare = NodeUtils.getChildByName(cell, 'rare');
            name.getComponent(cc.Label).string = LanguageUtils.getV(monsterData.name);
            Loader.loadDynamicSprite(rare, 'images/pet/sels/pet_xuanzhongkuang_0' + 5);
        }
        let tipsNode = NodeUtils.getChildByName(cell, 'tipsNode');
        //更新红点
        let updateState = () => {
            let state = MyServer.sdPlayer.handBook.getStatus(bookID);
            tipsNode.active = state === E_HandBookStatus.Doing;
            IAsync.dispatch(UPDATE_TUJIAN_RED_PONIT);
        }

        if (bookState !== E_HandBookStatus.Undo) {
            Button.addDefaultListener(cell, () => {
                let rewardArr = WndTujianTool.getPetRewardDataArr(bookID);
                WndTujianPetDetail.open(monsterData, rewardArr, updateState);
            })
        }
        updateState();

    }
    /**设置宠物信息
     * 
     * @param bookID 图鉴ID
     * @param configID 宠物配置ID
     * @param cell 
     */
    private initPetInfo(bookID: number, configID: number, cell: cc.Node) {
        let havePetList = MyServer.sdPlayer.petManager.getOwnedList();
        let config = CDPet.getData(configID);
        //是否拥有该宠物
        let isOwn = havePetList.indexOf(configID) >= 0;
        let name = NodeUtils.getChildByName(cell, 'name');
        let rare = NodeUtils.getChildByName(cell, 'rare');
        Loader.loadDynamicSprite(rare, 'images/pet/sels/pet_xuanzhongkuang_0' + config.rare);
        let unlockNode = NodeUtils.getChildByName(cell, 'unlockNode');
        let mask = NodeUtils.getChildByName(cell, 'mask');
        let icon = NodeUtils.getChildByName(cell, 'icon');
        let iconUnlock = NodeUtils.getChildByName(cell, 'iconUnlock');
        Loader.loadDynamicSprite(icon, WndIconUtils.getPetHeadIcon(config));
        Loader.loadDynamicSprite(iconUnlock, WndIconUtils.getPetHeadIcon(config));
        mask.active = !isOwn;
        unlockNode.active = isOwn;
        icon.color = cc.Color.BLACK;
        icon.active = !isOwn
        name.getComponent(cc.Label).string = LanguageUtils.getV(config.name);
        if (isOwn) {
            let tipsNode = NodeUtils.getChildByName(cell, 'tipsNode');
            //更新红点
            let updateState = () => {
                let state = MyServer.sdPlayer.handBook.getStatus(bookID);
                tipsNode.active = state === E_HandBookStatus.Doing;
            }
            Button.addDefaultListener(cell, () => {
                let rewardArr = WndTujianTool.getPetRewardDataArr(bookID);
                
                WndTujianPetDetail.open(configID, rewardArr, updateState);
            })
            updateState();
        }


    }

    /**设置装备信息 */
    private initEquipInfo(group: number) {
        let scrollView = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_equip');
        this.scrollViews[1] = scrollView;
        let equipNode = NodeUtils.getChildByName(this.prefabUINode, 'equipNode');
        let content = NodeUtils.getChildByName(scrollView, "content");
        let equipIcon = NodeUtils.getChildByName(this.prefabUINode, 'equipIcon');
        content.removeAllChildren();

        //品质列表
        let colorArr: number[] = WndTujianTool.getColorList();
        //外层垂直列表
        for (let i = 0; i < colorArr.length; ++i) {
            //创建外层部位列表
            let newequipNode = NodeUtils.instantiate(equipNode);
            newequipNode.x = 0;
            newequipNode.y = 0;
            //左上角名称
            let equipName = NodeUtils.getChildByName(newequipNode, 'equipName');
            equipName.getComponent(cc.Label).string = QualityUtils.getQualityDesc(colorArr[i]) + '  ' + this.groupEquipName[group];

            //获取对应品质的装备列表
            let bookdatas = WndTujianTool.getBookDtByGroup(tujianTagType.EQUIP, group);
            let iconDt: CDItem[] = [];
            /**获取符合条件的装备物品配置数据 */
            for (let k = 0; k < bookdatas.length; ++k) {
                let itemDt = CDItem.getData(bookdatas[k].itemid);
                if (itemDt && itemDt.color === colorArr[i]) {
                    iconDt.push(itemDt);
                }
            }
            //初始化icon
            let layout = NodeUtils.getChildByName(newequipNode, 'equipLayout');
            let ownNum = 0;
            //内层列表
            for (let j = 0; j < iconDt.length; ++j) {
                let newNode = NodeUtils.instantiate(equipIcon);
                newNode.x = 0;
                newNode.y = 0;
                let wupinkuang_01 = NodeUtils.getChildByName(newNode, 'wupinkuang_01');
                ComItemNodeUtils.updateInfo(iconDt[j].itemType, iconDt[j].id, wupinkuang_01, '', -1, false, true);
                Button.removeDefaultListener(wupinkuang_01);


                Button.addDefaultListener(wupinkuang_01, () => {
                    let rewardDt = WndTujianTool.getEquipRewardDataArr(iconDt[j].id);
                    WndEquipPossible.open(iconDt[j].id, updateState, rewardDt);
                })
                let tipsNode = NodeUtils.getChildByName(newNode, 'tipsNode');;
                wupinkuang_01.active = false;
                let itemID = iconDt[j].id;
                let bookState = WndTujianTool.getHandBookState(WndTujianTool.getEquipRewardDataArr(itemID)[1]);
                //更新红点
                let updateState = () => {
                    let state = WndTujianTool.getHandBookState(WndTujianTool.getEquipRewardDataArr(itemID)[1]);
                    tipsNode.active = state === E_HandBookStatus.Doing;
                    IAsync.dispatch(UPDATE_TUJIAN_RED_PONIT);
                }
                /**图鉴图标显示 */
                if (itemID && (bookState === E_HandBookStatus.Doing || bookState === E_HandBookStatus.Done)) {
                    wupinkuang_01.active = true;
                    ownNum += 1;
                    updateState();
                }

                layout.addChild(newNode);
            }
            //解锁数量
            let unlock_num = NodeUtils.getChildByName(newequipNode, 'unlock_num');
            unlock_num.getComponent(cc.Label).string = ownNum + '/' + iconDt.length;
            content.addChild(newequipNode);
            cc.tween(newequipNode)
                .to(0.5, { opacity: 255 })
                .start()
        }
    }



    /**初始化装备分组*/
    private equip_group_btnList() {
        let groupEquipFramesName = WndTujianTool.getGroupEquipFramesName();
        let colorArr: number[] = WndTujianTool.getColorList();
        /**分组高亮 */
        let updateHighLight = (idx: number) => {
            this.curClickEquipGroupTag = idx;
            for (let i = 0; i < this.equipPositionList.length; ++i) {
                if (idx == i) {
                    Loader.loadDynamicSprite(this.equipPositionList[i], 'images/tujian/' + groupEquipFramesName[i] + '_l');

                } else {
                    Loader.loadDynamicSprite(this.equipPositionList[i], 'images/tujian/' + groupEquipFramesName[i]);
                }
            }
        }
        /**是否显示红点 */
        let isShowTips = (group: number): boolean => {
            let data = WndTujianTool.getBookDtByGroup(tujianTagType.EQUIP, group);
            let filterData: CDHandBook[] = [];
            for (let i = 0; i < colorArr.length; ++i) {
                /**获取符合条件的装备物品配置数据 */
                for (let k = 0; k < data.length; ++k) {
                    let itemDt = CDItem.getData(data[k].itemid);
                    if (itemDt && itemDt.color === colorArr[i]) {
                        filterData.push(data[k]);
                    }
                }
            }
            for (let k = 0; k < filterData.length; ++k) {
                let bookId = filterData[k].id;
                let state = MyServer.sdPlayer.handBook.getStatus(bookId);
                if (state === E_HandBookStatus.Doing) {
                    return true;
                }
            }
            return false;
        }
        for (let i = 0; i < E_HandBookGroup.EnumCount; ++i) {
            let btn_item = NodeUtils.getChildByName(this.prefabUINode, 'btn_item')
            let cloneItem = NodeUtils.instantiate(btn_item);
            let content = NodeUtils.getChildByName(this.scroll_group_equip, 'content');
            cloneItem.parent = content;
            cloneItem.active = true;
            this.equipPositionList.push(cloneItem);
            Loader.loadDynamicSprite(cloneItem, 'images/tujian/' + groupEquipFramesName[i])
            let updateRed = () => {
                cloneItem.getChildByName('tipsNode').active = isShowTips(i);
            }
            updateRed();
            IAsync.on(UPDATE_TUJIAN_RED_PONIT, cloneItem, updateRed);
            Button.addDefaultListener(cloneItem, () => {
                if (this.curClickEquipGroupTag === i) {
                    return;
                }
                updateHighLight(i);
                //this.UpdateUnlockNums(type);
                this.initEquipInfo(i);
            })
        }
        updateHighLight(0);
    }

    /**武器是否拥有
     * 
     * @param itemID 
     * @returns 
     */
    private isOwnEquip(itemID: number): boolean {
        let ownList = MyServer.sdPlayer.equipManager.getEquipValues();
        for (let i = 0; i < ownList.length; ++i) {
            let configId = ownList[i].configId;
            if (itemID == configId) {
                return true;
            }
        }
        return false;
    }

}