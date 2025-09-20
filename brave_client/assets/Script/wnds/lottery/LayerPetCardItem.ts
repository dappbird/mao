import { Loader } from "../../api/io/Loader";
import { CDPet } from "../../data/excel/CDPet";
import { Pet } from "../../data/struct/Pet";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { WndIconUtils } from "../utils/WndIconUtils";



const { ccclass, property } = cc._decorator;

@ccclass
export default class LayerPetCardItem extends cc.Component {
    @property(cc.Label)
    petLv = null;

    @property(cc.Label)
    petName = null;

    @property(cc.Node)
    role_sp = null;

    @property(cc.Node)
    firstGet_sp = null;

    @property(cc.Node)
    lightRoot = null;


    /**初始化卡片信息
     * 
     * @param petDt 宠物数据
     * @param isFirst  是否首次获得
     */
    public initView(petDt: Pet, isFirst: boolean) {
        const configDt = CDPet.getData(petDt.configId);
        //等级
        this.petLv.string = 'Lv.' + petDt.petLevel;
        //名称
        this.petName.string = LanguageUtils.getV(configDt.name);
        //宠物图片
        let url = WndIconUtils.getPetHeadIcon(petDt)
        Loader.loadDynamicSprite(this.role_sp, url);
        //首次获得
        this.firstGet_sp.active = isFirst;
        //品质
        let quality = configDt.color;
        let qualityNodeList = this.lightRoot.children;
        for (let i = 0; i < qualityNodeList.length; ++i) {
            let idx = i + 1;
            qualityNodeList[i].active = quality == idx;
        }
    }
}
