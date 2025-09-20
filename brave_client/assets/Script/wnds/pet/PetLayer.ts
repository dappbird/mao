import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { ApiUtils } from "../../api/utils/ApiUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDPet } from "../../data/excel/CDPet";
import { E_PetPos } from "../../data/defs/pet/E_PetPos";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDPet } from "../../data/server/SDPet";
import { Pet } from "../../data/struct/Pet";
import { PetManager } from "../../data/struct/PetManager";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { E_JumpID } from "../utils/E_JumpID";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndJumpTo } from "../utils/WndJumpTo";
import { WndPetDetail } from "./details/WndPetDetail";
import { WndPetBatchDecompose } from "./WndPetBatchDecompose";
import { WndPetExtendCapacity } from "./WndPetExtendCapacity";
import { WndPetFight } from "./WndPetFight";
import { WndPetPreview } from "./WndPetPreview";



/**
 * 宠物界面
 */
export class PetLayer extends cc.Node {
    /**当前页面 */
    public static instance: PetLayer = null;
    /**显示类型 */
    public static petPosType = E_PetPos.None;
    /**排序类型 */
    public static petSortType = 0;

    /**预制节点 */
    protected prefabNode: cc.Node = null;

    /**在分解状态 */
    protected inDecomposeMode = false;
    /**分解id */
    protected decomposeIds: number[] = [];


    /**
     * 构造
     * @param cb 
     */
    public constructor(cb: Function) {
        super();
        PetLayer.instance = this;
        NodeUtils.addDefaultWidget(this);

        if (!PetLayer.petSortType) {
            const st = Loader.getLocalStorage(PetLayer.sortTypeLocalStorage + '_' + MyServer.sdPlayer.playerId) || '1';
            PetLayer.petSortType = parseInt(st);
        }

        Loader.loadRes('prefabs/pet/pet_main', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);
            cb && cb();

            //初始化ui
            this.prefabNode = node;
            this.initUI();
        });
    }


    /**
     * 释放
     * @returns 
     */
    public destroy(): boolean {
        if (PetLayer.instance === this) {
            PetLayer.instance = null;
        }
        return super.destroy();
    }


    /**初始化ui */
    protected initUI(): void {
        this.initCtrlBtns();
        this.initBottomBtns();
        this.initCapacity();
        this.initDecomposeBtn();
        this.initScrollView();

        //
        this.setShowPosType(PetLayer.petPosType);
    }


    /**
    * 分解按钮
    */
    protected initDecomposeBtn(): void {
        const node = NodeUtils.getChildByName(this.prefabNode, 'top_right_btns');
        const confirm = NodeUtils.getChildByName(node, 'btn_dc_confirm');
        const batch = NodeUtils.getChildByName(node, 'btn_dc_batch');
        const updateState = () => {
            this.inDecomposeMode = !this.inDecomposeMode;
            IAsync.dispatch(PetLayer.EVENT_DecomposeMode);
            if (this.inDecomposeMode) {
                confirm.children[0].getComponent(cc.Label).string = '确认分解';
                batch.children[0].getComponent(cc.Label).string = '取消分解';
            }
            else {
                confirm.children[0].getComponent(cc.Label).string = '分 解';
                batch.children[0].getComponent(cc.Label).string = '批量分解';
            }
        };

        Button.addDefaultListener(confirm, () => {
            if (this.inDecomposeMode) {
                this.processDecompose(updateState);
            }
            else {
                updateState();
            }
        });

        Button.addDefaultListener(batch, () => {
            if (this.inDecomposeMode) {
                updateState();
            }
            else {
                WndPetBatchDecompose.open();
            }
        });


        //排序方式
        {
            const btn = NodeUtils.getChildByName(node, 'btn_sort_type');
            const sortLayer = btn.children[0];
            const chs = sortLayer.children;
            Button.addDefaultListener(btn, () => {
                if (!sortLayer.active) {
                    sortLayer.active = true;
                    const isOne = PetLayer.petSortType === 1;
                    chs[0].children[0].active = isOne;
                    chs[0].children[1].active = !isOne;
                    chs[1].children[0].active = !isOne;
                    chs[1].children[1].active = isOne;
                }
            });

            NodeUtils.touchNodesOutside([btn, sortLayer], btn, () => {
                if (sortLayer.active) {
                    sortLayer.active = false;
                }
            });

            const selSortType = (idx: number) => {
                sortLayer.active = false;
                PetLayer.petSortType = idx;
                IAsync.dispatch(PetLayer.EVENT_SortTypeUpdate, idx);
                Loader.setLocalStorage(PetLayer.sortTypeLocalStorage + '_' + MyServer.sdPlayer.playerId, idx + '');
            };
            Button.addDefaultListener(chs[0], () => {
                selSortType(1);
            });
            Button.addDefaultListener(chs[1], () => {
                selSortType(2);
            });
        }


        //默认不在分解状态
        this.inDecomposeMode = true;
        updateState();
    }


    /**
     * 分解
     */
    protected processDecompose(cb: Function): void {
        if (this.decomposeIds.length === 0) {
            SuspendTip.add('请选择要分解的宠物！');
            return;
        }
        IAsync.on(Proto.reqPetDecompose(this.decomposeIds), this, (code: number, ids: number[], drop: string) => {
            if (0 === code && ids && ids.length > 0 && drop) {
                WndGetReward.open(drop);
            }
            cb && cb();
            this.decomposeIds.length = 0;
            return true;
        });
    }


    /**扩容 */
    protected extendBagCapacity(): void {
        WndPetExtendCapacity.open();
    }


    /**
    * 背包容量
    */
    protected initCapacity(): void {
        const node = NodeUtils.getChildByName(this.prefabNode, 'capacity_extend');

        //数量
        {
            const numl = NodeUtils.getChildByName(node, 'num').getComponent(cc.Label);
            const update = () => {
                const nowv = MyServer.sdPlayer.petManager.getPetKeys().length;
                const maxv = SDPet.getBagCapacity(MyServer.sdPlayer);
                numl.string = nowv + '/' + maxv;
            };
            update();
            IAsync.on(PetManager.EVENT_ID, node, update);
            IAsync.on(PetManager.TOTAL_EVENT_ID, node, update);
        }

        //扩容
        {
            const btn = NodeUtils.getChildByName(node, 'btn');
            Button.addDefaultListener(btn, () => {
                this.extendBagCapacity();
            });
        }
    }


    /**显示类型 */
    protected setShowPosType(pos: E_PetPos): void {
        PetLayer.petPosType = pos;
        const node = NodeUtils.getChildByName(this.prefabNode, 'ctrl_btns');
        const chs = node.children;
        for (let i = 0; i < E_PetPos.EnumCount; i++) {
            chs[i].scale = i === pos ? 1.2 : 1;
        }
        IAsync.dispatch(PetLayer.EVENT_UpdateSelPos, pos);
    }


    /**
     * 控制按钮
     */
    protected initCtrlBtns(): void {
        const node = NodeUtils.getChildByName(this.prefabNode, 'ctrl_btns');
        const chs = node.children;
        if (chs.length !== E_PetPos.EnumCount) {
            console.error('ctrl btns length !== EnumCount');
        }
        for (let i = 0; i < E_PetPos.EnumCount; i++) {
            Button.addDefaultListener(chs[i], () => {
                this.setShowPosType(i);
            }, cc.Button.Transition.COLOR);
        }
    }


    /**
     * 底部按钮
     */
    protected initBottomBtns(): void {
        const node = NodeUtils.getChildByName(this.prefabNode, 'bottom_btns');

        //预览
        {
            const btn = NodeUtils.getChildByName(node, 'btn_preview');
            let pet = MyServer.sdPlayer.petManager.getOwnedList();
            btn.gray = pet.length <= 0;
            Button.addDefaultListener(btn, () => {
                if (pet.length <= 0) {
                    return;
                }
                WndPetPreview.open();
            });
        }

        //布阵
        {
            const btn = NodeUtils.getChildByName(node, 'guide_btn_embattle');
            let event = [E_RedEvent.RedPoint_Pet_UpFight_Update];
            RedSpot.addRedPoint(btn, event, RED_TYPE.common);
            Button.addDefaultListener(btn, () => {
                WndPetFight.open();
            });
        }

        //召唤
        {
            const btn = NodeUtils.getChildByName(node, 'btn_call');
            Button.addDefaultListener(btn, () => {
                WndJumpTo.process(E_JumpID.Lottery, null);
            });
        }
    }


    /**
     * 初始化列表
     */
    protected initScrollView(): void {
        const node = NodeUtils.getChildByName(this.prefabNode, 'view_bg');
        const scrollRoot = NodeUtils.getChildByName(node, 'scroll_view_root');
        const prefab = NodeUtils.getChildByName(node, 'view_item');

        const idList: number[] = [];

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < idList.length) {
                typeID[0] = 1;
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, id: number, cell: cc.Node) => {
            const pet = MyServer.sdPlayer.petManager.getPet(id);
            if (!pet) {
                return;
            }

            const config = CDPet.getData(pet.configId);
            if (!config) {
                return;
            }

            //icon
            const iconNode = NodeUtils.getChildByName(cell, 'icon');
            Loader.loadDynamicSprite(iconNode, WndIconUtils.getPetHeadIcon(pet));
            Loader.loadDynamicSprite(cell, 'images/pet/sels/pet_xuanzhongkuang_0' + config.color);

            //名称 + 战力
            {
                const bg = NodeUtils.getChildByName(cell, 'desc_bg');
                const name = NodeUtils.getChildByName(bg, 'name').getComponent(cc.Label);
                name.string = LanguageUtils.getV(config.name);

                const word = NodeUtils.getChildByName(bg, 'num').getComponent(cc.Label);
                word.string = StringUtils.getBigNumberShow(SDPet.getFightScore(MyServer.sdPlayer, id));
            }

            //等级
            {
                const word = NodeUtils.getChildByName(cell, 'lv_num').getComponent(cc.Label);
                word.string = 'Lv.' + pet.petLevel;
            }

            //属性
            {
                const quality = NodeUtils.getChildByName(cell, 'quality');
                const types = NodeUtils.getChildByName(quality, 'types').children;
                const rares = NodeUtils.getChildByName(quality, 'rares').children;
                const poss = NodeUtils.getChildByName(quality, 'poss').children;
                for (let i = 0, len = types.length; i < len; i++) {
                    types[i].active = (i + 1) === config.petType;
                }
                for (let i = 0, len = rares.length; i < len; i++) {
                    rares[i].active = (i + 1) === config.rare;
                }
                for (let i = 0, len = poss.length; i < len; i++) {
                    poss[i].active = (i + 1) === config.position;
                }
            }

            //出战标志
            {
                const flag = NodeUtils.getChildByName(cell, 'battle_flag');
                flag.active = pet.fightPos > 0;
            }

            //上锁标志
            {
                const flag = NodeUtils.getChildByName(cell, 'lock');
                flag.active = pet.lock;
            }

            //选中标志
            {
                const selFlag = NodeUtils.getChildByName(cell, 'sel_flag');
                if (this.inDecomposeMode && this.decomposeIds.indexOf(pet.petId) >= 0) {
                    selFlag.active = true;
                }
                else {
                    selFlag.active = false;
                }

                Button.removeDefaultListener(cell);
                Button.addDefaultListener(cell,
                    () => {
                        if (!this.inDecomposeMode) {
                            WndPetDetail.open(pet.petId);
                            return;
                        }
                        if (pet.lock) {
                            SuspendTip.add('请选择未上锁的宠物！');
                            return;
                        }
                        if (pet.fightPos > 0) {
                            SuspendTip.add('请选择未参战的宠物！');
                            return;
                        }
                        const idx = this.decomposeIds.indexOf(pet.petId);
                        if (idx === -1) {
                            this.decomposeIds.push(pet.petId);
                            selFlag.active = true;
                        }
                        else {
                            this.decomposeIds.splice(idx, 1);
                            selFlag.active = false;
                        }
                    },
                    cc.Button.Transition.COLOR
                );
            }

            //灰度
            cell.gray = this.inDecomposeMode && (pet.lock || pet.fightPos > 0);
        };

        const ctrl = ScrollViewUtils.createCells(
            scrollRoot,
            prefab,
            getCellTypeID,
            updateCell,
            true,
            { paddingTop: 10, paddingDown: 10, cellDx: 10, cellDy: 10, dynamicReplace: true }
        );  //, { rowColSize: 4 }
        ctrl.resetCapacity(idList.length);
        const fenjiekuang = NodeUtils.getChildByName(node, 'pet_fenjiekuang');
        const updateShow = () => {
            SDPet.getIdList(MyServer.sdPlayer, PetLayer.petPosType, PetLayer.petSortType, idList);
            fenjiekuang.active = this.inDecomposeMode;
            //更新
            ctrl.resetCapacity(idList.length);
            ctrl.updateAll();
        };

        IAsync.on(PetLayer.EVENT_UpdateSelPos, node, updateShow);
        IAsync.on(PetLayer.EVENT_DecomposeMode, node, updateShow);
        IAsync.on(PetLayer.EVENT_SortTypeUpdate, node, updateShow);
        IAsync.on(PetManager.EVENT_ID, node, updateShow);

        //改
        IAsync.on(Pet.TOTAL_EVENT_ID, node, (petId: number) => {
            const cell = ctrl.getCell(1, petId);
            if (cell) {
                updateCell(1, petId, cell);
            }
        });
    }


    //-------------------------------------

    /**本地存储名 */
    protected static sortTypeLocalStorage = 'pet_list_sort_type';

    /**事件-选择位置类型 */
    protected static EVENT_UpdateSelPos = 'PetEvent_SelPos';
    /**事件-选择位置类型 */
    protected static EVENT_DecomposeMode = 'PetEvent_DecomposeMode';
    /**事件-排序方式变化 */
    protected static EVENT_SortTypeUpdate = 'PetEvent_SortTypeUpdate';
}