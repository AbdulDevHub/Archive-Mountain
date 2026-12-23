# Program: Avocado Frenzy
# Name: Abdul Khan
# Date: April 15, 2022
# Description: Graphically Visualize US Avocado Sales Data

import pandas as pd
import matplotlib.pyplot as plt

"""----------------Access File & Extract Data----------------"""
# Safely Find & Open File, Otherwise Alert User Of Failure
avocado_sales_data = ""
try: avocado_sales_data = pd.read_csv('US_avocado_sales.csv')
except: print("THE FILE COULD NOT BE FOUND OR IS INACCESSIBLE!")

# Extract All Necessary/Relevant Data
regions = avocado_sales_data['Region'].values
total_volumes = avocado_sales_data['Total Volume'].values
years = avocado_sales_data['Year'].values
prices = avocado_sales_data['AveragePrice'].values
"""----------------------------------------------------------"""

"""Graph 1 | Horizontal Bar Graph | Total Avocado Volume Sold Regionally"""
# Create & Format Graph
fig1, ax1 = plt.subplots()
ax1.barh(regions, total_volumes, color='#90B134')

# Label Then Output Graph
ax1.set_title('Total Avocado Volume Sold Regionally')
ax1.set_xlabel('Total Avocado Volume Sold')
ax1.set_ylabel('Region')
plt.show()
"""---------------------------------------------------------------------"""

"""Graph 2 | Vertical Bar Graph | Total Avocado Volume Sold (2015-2018)"""
# Create & Format Graph
fig2, ax2 = plt.subplots()
ax2.bar(years, total_volumes, color='#90B134')

# Label Then Output Graph
ax2.set_title('Total Avocado Volume Sold (2015-2018)')
ax2.set_xlabel('Year')
ax2.set_ylabel('Total Avocado Volume Sold')
plt.show()
"""--------------------------------------------------------------------"""

"""Graph 3 | Scatter Graph 1 | Avocado Prices (2015-2018)"""
# Create & Format Graph
fig3, ax3 = plt.subplots()
ax3.scatter(years, prices, color='#90B134')

# Label Then Output Graph
ax3.set_title('Avocado Prices (2015-2018)')
ax3.set_xlabel('Year')
ax3.set_ylabel('Avocado Price')
plt.show()
"""------------------------------------------------------"""

"""Graph 4 | Scatter Graph 2 | Avocado Regional Prices (2015-2018)"""
# Create & Format Graph
fig4, ax4 = plt.subplots()
ax4.scatter(regions, prices, color='#90B134')

# Label Then Output Graph
ax4.set_title('Avocado Regional Prices (2015-2018)')
ax4.set_xlabel('Region')
ax4.set_ylabel('Avocado Price')
plt.show()
"""---------------------------------------------------------------"""
