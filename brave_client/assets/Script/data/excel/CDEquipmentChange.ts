import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDEquipmentChange {
	/**装备等级*/
	id,
	/**精炼消耗道具*/
	costItem,
	/**转化消耗*/
	costNum,
	/**基础掉落组id，掉落组id = 基础id+装备部位*10+color*/
	baseChangeid,

	/**枚举数量*/
	EnumCount
}



export class CDEquipmentChange{
	/**装备等级*/
	public id: number;
	/**精炼消耗道具*/
	public costItem: number;
	/**转化消耗*/
	public costNum: number;
	/**基础掉落组id，掉落组id = 基础id+装备部位*10+color*/
	public baseChangeid: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDEquipmentChange.id: return this.id;
			case E_CDEquipmentChange.costItem: return this.costItem;
			case E_CDEquipmentChange.costNum: return this.costNum;
			case E_CDEquipmentChange.baseChangeid: return this.baseChangeid;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDEquipmentChange.id: this.id = v; break;
			case E_CDEquipmentChange.costItem: this.costItem = v; break;
			case E_CDEquipmentChange.costNum: this.costNum = v; break;
			case E_CDEquipmentChange.baseChangeid: this.baseChangeid = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDEquipmentChange> = new HashMap<number, CDEquipmentChange>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDEquipmentChange[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDEquipmentChange();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].costItem = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].costNum = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].baseChangeid = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDEquipmentChange{
		return this.datas ? this.datas.get(id) : null;
	}
}
