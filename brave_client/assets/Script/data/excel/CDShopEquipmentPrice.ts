import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDShopEquipmentPrice {
	/**装备等级*/
	id,
	/**价格加成(百分比)*/
	priceAdd,

	/**枚举数量*/
	EnumCount
}



export class CDShopEquipmentPrice{
	/**装备等级*/
	public id: number;
	/**价格加成(百分比)*/
	public priceAdd: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDShopEquipmentPrice.id: return this.id;
			case E_CDShopEquipmentPrice.priceAdd: return this.priceAdd;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDShopEquipmentPrice.id: this.id = v; break;
			case E_CDShopEquipmentPrice.priceAdd: this.priceAdd = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDShopEquipmentPrice> = new HashMap<number, CDShopEquipmentPrice>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDShopEquipmentPrice[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDShopEquipmentPrice();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].priceAdd = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDShopEquipmentPrice{
		return this.datas ? this.datas.get(id) : null;
	}
}
