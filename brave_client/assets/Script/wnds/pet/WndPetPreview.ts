import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDMath, E_CDMath } from "../../data/excel/CDMath";
import { CDPet } from "../../data/excel/CDPet";
import { CDSkill } from "../../data/excel/CDSkill";
import { MyServer } from "../../data/MyServer";
import { ColorUtils } from "../../utils/ColorUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndDescUtils } from "../utils/WndDescUtils";


/**
 * 宠物-预览
 */
export class WndPetPreview extends PrefabUIWnd {

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('pet/pet_preview');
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
            word.string = LanguageUtils.getV(416);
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
        this.initAttrList(node);
        this.initAttrPassSkillList(node);


    }

    /**属性列表 */
    private initAttrList(node: cc.Node) {
        let fightList = MyServer.sdPlayer.petManager.getFightingKeys();
        let attribute_content_bg = NodeUtils.getChildByName(node, 'attribute_content_bg');
        let scrollRoot = NodeUtils.getChildByName(attribute_content_bg, 'scroll_view_root');
        let attribute_cell = NodeUtils.getChildByName(node, 'attribute_cell');
        let list: any[] = [];
        this.getAttrData(list);
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < list.length) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };


        const updateCell = (type: number, index: number, cell: cc.Node, idx: number) => {
            const cellChs = cell.children;
            //属性名
            cellChs[1].getComponent(cc.RichText).string = list[idx][0];
            //属性值
            let numTag = list[idx][1] > 0 ? '+' : '';
            cellChs[2].getComponent(cc.RichText).string = ColorUtils.addRichTextColor(StringUtils.getBigNumberShow(numTag + list[idx][1]), cc.Color.GREEN);
        };

        const ctrl = ScrollViewUtils.createCells(scrollRoot, attribute_cell, getCellTypeID, updateCell, true,
            { cellDy: 10, paddingLeftRatio: 1 });
        ctrl.resetCapacity(fightList.length);
    }

    /**被动描述列表 */
    private initAttrPassSkillList(node: cc.Node) {
        let fightList = MyServer.sdPlayer.petManager.getFightingKeys();
        let passive_content_bg = NodeUtils.getChildByName(node, 'passive_content_bg');
        let scrollRoot = NodeUtils.getChildByName(passive_content_bg, 'scroll_view_root');
        let passive_cell = NodeUtils.getChildByName(node, 'passive_cell');
        let list: any[] = [];
        this.getPassiveData(list);
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < list.length) {
                typeID[0] = 1;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };


        const updateCell = (type: number, index: number, cell: cc.Node, idx: number) => {
            const cellChs = cell.children;
            //属性名
            cellChs[1].getComponent(cc.RichText).string = list[idx];

        };
        const ctrl = ScrollViewUtils.createCells(scrollRoot, passive_cell, getCellTypeID, updateCell, true,
            { cellDy: 30, paddingLeftRatio: 1 });
        ctrl.resetCapacity(fightList.length);
    }

    /**被动描述列表 */
    private getPassiveData(list: any[]) {
        let fightList = MyServer.sdPlayer.petManager.getFightingKeys();
        for (let i = 0; i < fightList.length; ++i) {
            let petID = fightList[i];
            let pet = MyServer.sdPlayer.petManager.getPet(petID);
            let config = CDPet.getData(pet.configId);
            let passSkill = config.passiveSkill;
            for (let j = 0; j < passSkill.length; ++j) {
                if (!passSkill[j]) {
                    continue;
                }
                const skillConfig = CDSkill.getData(passSkill[j]);
                const des = WndDescUtils.getPetSkillDesc(pet, skillConfig);
                if (des) {
                    list.push(des);
                }
            }
        }
    }

    /**宠物属性列表 */
    private getAttrData(list: any[]) {
        let fightList = MyServer.sdPlayer.petManager.getFightingKeys();
        for (let i = 0; i < fightList.length; ++i) {
            let petID = fightList[i];
            let pet = MyServer.sdPlayer.petManager.getPet(petID);
            let config = CDPet.getData(pet.configId);
            let math = config.baseMath + pet.petLevel;
            const mathConfig = CDMath.getData(math);
            if (!config) {
                console.error('pet attribute math config not found , mathId = ' + math);
                return;
            }
            for (let i = E_CDMath.id + 1; i < E_CDMath.EnumCount; i++) {
                let arr = [];
                const v = mathConfig.getAttr(i);
                let des = WndDescUtils.getAttrDesc(i);
                let num = v;
                if (v == 0) {
                    continue;
                }
                arr.push(des);
                arr.push(num);
                list.push(arr);
            }
        }
    }
}