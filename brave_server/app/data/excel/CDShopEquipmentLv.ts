import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDShopEquipmentLv {
	/**id*/
	id,
	/**关卡id(符号>=)--主线关卡id，范围内的获取指定装备等级，商品生成后保留装备等级*/
	upStageid,
	/**等级随机值*/
	equipmentLv,

	/**枚举数量*/
	EnumCount
}



export class CDShopEquipmentLv{
	/**id*/
	public id: number;
	/**关卡id(符号>=)--主线关卡id，范围内的获取指定装备等级，商品生成后保留装备等级*/
	public upStageid: number;
	/**等级随机值*/
	public equipmentLv: number[];


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDShopEquipmentLv.id: return this.id;
			case E_CDShopEquipmentLv.upStageid: return this.upStageid;
			case E_CDShopEquipmentLv.equipmentLv: return this.equipmentLv;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDShopEquipmentLv.id: this.id = v; break;
			case E_CDShopEquipmentLv.upStageid: this.upStageid = v; break;
			case E_CDShopEquipmentLv.equipmentLv: this.equipmentLv = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDShopEquipmentLv> = new HashMap<number, CDShopEquipmentLv>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDShopEquipmentLv[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDShopEquipmentLv();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].upStageid = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].equipmentLv = [];
			const attrArray = list[i].equipmentLv;
			const arraySize = byte.readInt32();
			for (let j = 0; j < arraySize; j++) {
				attrArray[j] = byte.readInt32();
			}
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDShopEquipmentLv{
		return this.datas ? this.datas.get(id) : null;
	}
}
