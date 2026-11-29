export default {
  numberedList(myArray: string[], indentCount: number) {
    const indent = " ".repeat(indentCount);
    let list = "";
    myArray.forEach((element, index) => {
      const lines = element.split("\n");
      const number = index + 1;
      // Append '\n' at the end of every element, except the last.
      if (index < myArray.length - 1 || lines.length > 1) {
        list = list.concat(`${indent}${number}. ${lines[0]}\n`);
      } else {
        list = list.concat(`${indent}${number}. ${lines[0]}`);
      }

      // For each additional line:
      const numberWidth = String(number).length;
      const numberIndent = " ".repeat(numberWidth) + "  ";
      lines.slice(1).forEach((line) => {
        list = list.concat(`${indent}${numberIndent}${line}\n`);
      });
    });
    return list;
  },
  indentedList(myArray: string[], indentCount: number) {
    const indent = " ".repeat(indentCount);
    let list = "";
    myArray.forEach((element, index) => {
      // Append '\n' at the end of every element, except the last.
      if (index < myArray.length - 1) {
        list += indent + element + "\n";
      } else {
        list += indent + element;
      }
    });
    return list;
  },
};
