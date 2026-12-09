export default {
  numberedList(myArray: string[], indentCount: number) {
    const indent = " ".repeat(indentCount);
    let list = "";
    myArray.forEach((element, index) => {
      const lines = element.split("\n");
      const number = index + 1;
      // Append '\n' at the end of every element, except the last.
      const isLastPoint = index === myArray.length - 1;
      const hasAdditionalLines = lines.length > 1;
      list =
        isLastPoint && !hasAdditionalLines
          ? list.concat(`${indent}${number}. ${lines[0]}`)
          : list.concat(`${indent}${number}. ${lines[0]}\n`);

      // For each additional line:
      const numberWidth = String(number).length;
      const numberIndent = " ".repeat(numberWidth) + "  ";
      lines.slice(1).forEach((line, i) => {
        const isLastLine = i === lines.length - 2;
        list =
          isLastPoint && isLastLine
            ? list.concat(`${indent}${numberIndent}${line}`)
            : list.concat(`${indent}${numberIndent}${line}\n`);
      });
    });
    return list;
  },
  indentedList(myArray: string[], indentCount: number) {
    const indent = " ".repeat(indentCount);
    let list = "";
    myArray.forEach((element, index) => {
      // Append '\n' at the end of every element, except the last.
      const isLastPoint = index === myArray.length - 1;
      list += isLastPoint ? indent + element : indent + element + "\n";
    });
    return list;
  },
};
