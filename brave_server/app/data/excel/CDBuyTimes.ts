import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDBuyTimes {
	/**购买次数*/
	id,
	/**宠物背包花费(钻石)*/
	petBagCost,
	/**天赋重置花费*/
	talentResetCost,
	/**商店刷新价格*/
	marketRefreshCost,

	/**枚举数量*/
	EnumCount
}



export class CDBuyTimes{
	/**购买次数*/
	public id: number;
	/**宠物背包花费(钻石)*/
	public petBagCost: number;
	/**天赋重置花费*/
	public talentResetCost: number;
	/**商店刷新价格*/
	public marketRefreshCost: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDBuyTimes.id: return this.id;
			case E_CDBuyTimes.petBagCost: return this.petBagCost;
			case E_CDBuyTimes.talentResetCost: return this.talentResetCost;
			case E_CDBuyTimes.marketRefreshCost: return this.marketRefreshCost;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDBuyTimes.id: this.id = v; break;
			case E_CDBuyTimes.petBagCost: this.petBagCost = v; break;
			case E_CDBuyTimes.talentResetCost: this.talentResetCost = v; break;
			case E_CDBuyTimes.marketRefreshCost: this.marketRefreshCost = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDBuyTimes> = new HashMap<number, CDBuyTimes>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDBuyTimes[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDBuyTimes();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].petBagCost = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].talentResetCost = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].marketRefreshCost = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDBuyTimes{
		return this.datas ? this.datas.get(id) : null;
	}
}
