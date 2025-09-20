import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { E_PetPos } from "../../data/defs/pet/E_PetPos";
import { MyServer } from "../../data/MyServer";
import { SDPet } from "../../data/server/SDPet";
import { PetManager } from "../../data/struct/PetManager";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndPetDetail } from "./details/WndPetDetail";
import { PetLayer } from "./PetLayer";

/**
 * 宠物-上阵
 */
export class WndPetFight extends PrefabUIWnd {

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('pet/pet_goto_fight');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {

        NodeUtils.touchNodesOutside([node], this);

        //标题
        {
            const word = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            word.string = LanguageUtils.getV(435);
        }

        //提示
        {
            const btn = NodeUtils.getChildByName(node, 'btn_tip');
            Button.addDefaultListener(btn, () => {
                SuspendTip.add('即将开放，敬请期待');
            });
        }

        //返回
        {
            const btn = NodeUtils.getChildByName(node, 'btn_back');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        //阵型信息
        this.initScrollView(node);
    }


    /**
     * 初始化滚动列表
     * @param node 
     */
    protected initScrollView(node: cc.Node): void {
        const scrollRoot = NodeUtils.getChildByName(node, 'scroll_view_root');
        const prefab = NodeUtils.getChildByName(node, 'cell');
        const count = SDPet.getMaxFightPos();

        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < count) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, id: number, cell: cc.Node, idx: number) => {
            const posIndex = idx + 1;
            if (SDPet.isFightPosOpen(MyServer.sdPlayer, posIndex)) {
                cell.children[0].active = false;
                const baseNode = cell.children[1];
                baseNode.active = true;

                //位置
                {
                    const word = NodeUtils.getChildByName(baseNode, 'word_pos').getComponent(cc.Label);
                    word.string = '上阵' + posIndex;
                }
                let btn_goto = NodeUtils.getChildByName(baseNode, 'btn_goto');
                const btn_rest = NodeUtils.getChildByName(baseNode, 'btn_rest');
                const iconBg = NodeUtils.getChildByName(baseNode, 'pet_bg');
                const cs = iconBg.children;
                const pet = SDPet.getFightPosPet(MyServer.sdPlayer, posIndex);
                if (!btn_goto) {
                    btn_goto = NodeUtils.getChildByName(baseNode, 'guide_btn_goto');
                }
                if (idx == 0) {
                    btn_goto.name = 'guide_btn_goto';
                }
                if (pet) {
                    for (let i = 0, len = cs.length; i < len; i++) {
                        cs[i].active = true;
                        if (i === 0) {
                            Loader.loadDynamicSprite(cs[i], WndIconUtils.getPetHeadIcon(pet));
                        }
                        else {
                            cs[i].getComponent(cc.Label).string = 'Lv.' + pet.petLevel;
                        }
                    }
                    btn_goto.active = false;
                    btn_rest.active = true;
                    Button.removeDefaultListener(btn_rest);
                    Button.addDefaultListener(btn_rest, () => {
                        this.clickRest(pet.petId);
                    });
                }
                else {
                    for (let i = 0, len = cs.length; i < len; i++) {
                        cs[i].active = false;
                    }
                    btn_rest.active = false;
                    btn_goto.active = true;
                    Button.removeDefaultListener(btn_goto);
                    Button.addDefaultListener(btn_goto, () => {
                        this.clickGoto(posIndex);
                    });
                }
            }
            else {
                cell.children[1].active = false;
                const baseNode = cell.children[0];
                baseNode.active = true;

                const word = baseNode.children[0].getComponent(cc.Label);
                word.string = SDPet.getFightPosUnlockString(MyServer.sdPlayer, posIndex);
            }
        };

        const ctrl = ScrollViewUtils.createCells(scrollRoot, prefab, getCellTypeID, updateCell, true, { rowColSize: 1, cellDx: 10, cellDy: 10 });
        ctrl.resetCapacity(count);

        const update = () => {
            ctrl.updateAll();
        };

        IAsync.on(PetManager.TOTAL_EVENT_ID, node, update);
    }


    /**
     * 点了上阵
     * @param index 
     */
    protected clickGoto(index: number): void {
        const list = SDPet.getIdList(MyServer.sdPlayer, E_PetPos.None, PetLayer.petSortType, [], 1);
        if (list && list.length > 0) {
            WndPetDetail.open(list[0]);
        }
        else {
            SuspendTip.add('找不到可上阵的宠物！');
        }
    }


    /**
    * 点了休息
    * @param petId 
    */
    protected clickRest(petId: number): void {
        WndPetDetail.clickOffPos(petId);
    }
}